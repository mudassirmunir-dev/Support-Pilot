from types import SimpleNamespace as Obj
from unittest.mock import patch
from uuid import uuid4

import pytest
from fastapi import HTTPException
from pydantic import SecretStr

from backend.app.routes import operations as ops


@pytest.fixture
def sandbox(monkeypatch):
    monkeypatch.setattr(ops.settings, "stripe_test_key", SecretStr("sk_test_fixture"))
    monkeypatch.setattr(ops.settings, "stripe_price_id", "price_fixture")
    monkeypatch.setattr(
        ops.settings, "stripe_webhook_secret", SecretStr("whsec_fixture")
    )
    return uuid4()


def test_deny_invalid_signature(sandbox):
    with patch.object(ops, "operation") as rpc:
        with pytest.raises(HTTPException) as caught:
            ops.process_event(b"{}", "invalid")
        assert caught.value.status_code == 400
        rpc.assert_not_called()


def test_deny_live_key(sandbox, monkeypatch):
    monkeypatch.setattr(ops.settings, "stripe_test_key", SecretStr("sk_live_fixture"))
    with pytest.raises(HTTPException) as caught:
        ops.sandbox()
    assert caught.value.status_code == 503


def test_subscription_event(sandbox):
    event = Obj(
        livemode=False,
        type="customer.subscription.updated",
        id="evt_example",
        created=123,
        data=Obj(object=Obj(id="sub_example")),
    )
    item = Obj(price=Obj(id="price_fixture"), current_period_end=456)
    sub = ops.stripe.StripeObject.construct_from(
        {
            "id": "sub_example",
            "livemode": False,
            "items": {
                "data": [{"price": {"id": item.price.id}, "current_period_end": 456}]
            },
            "status": "active",
            "metadata": {"workspace": str(sandbox)},
            "cancel_at_period_end": True,
        },
        None,
    )
    with (
        patch.object(ops.stripe.Webhook, "construct_event", return_value=event),
        patch.object(ops.stripe.Subscription, "retrieve", return_value=sub),
        patch.object(ops, "operation") as rpc,
    ):
        ops.process_event(b"test", "fixture")
        rpc.assert_called_once_with(
            None,
            sandbox,
            "webhook",
            event=event.id,
            created=123,
            subscription="sub_example",
            status="active",
            ending=True,
            until=456,
        )


def test_mock_checkout_and_cancel(sandbox):
    user = Obj(user_id=uuid4())
    with (
        patch.object(ops, "operation", return_value={}) as lookup,
        patch.object(
            ops.stripe.checkout.Session, "create", return_value=Obj(url="sandbox")
        ) as checkout,
    ):
        assert ops.billing(sandbox, "checkout", user) == {"url": "sandbox"}
        assert checkout.call_args.kwargs["subscription_data"]["metadata"][
            "workspace"
        ] == str(sandbox)
        lookup.return_value = {"subscription": "sub_fixture", "status": "active"}
        with patch.object(ops.stripe.Subscription, "modify") as cancel:
            ops.billing(sandbox, "cancel", user)
            assert cancel.call_args.kwargs["cancel_at_period_end"] is True


@pytest.mark.parametrize("key,mode", [("sk_test_fixture", "sandbox"), ("sk_live_fixture", "disabled"), ("", "disabled")])
def test_public_catalog_never_exposes_credentials(sandbox, monkeypatch, key, mode):
    monkeypatch.setattr(ops.settings, "stripe_test_key", SecretStr(key))
    with patch.object(ops, "backend_rpc", return_value={"free": {}, "pro": {}}) as rpc:
        assert ops.plans() == {
            "plans": {"free": {}, "pro": {}}, "period": "calendar_month_utc",
            "billing": mode, "commercial_terms": None,
        }
        rpc.assert_called_once_with("plan_catalog", {})
