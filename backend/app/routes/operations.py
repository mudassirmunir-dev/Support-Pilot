from time import time
from typing import Literal
from uuid import UUID

import stripe
from fastapi import APIRouter, HTTPException, Query, Request
from starlette.concurrency import run_in_threadpool

from ..auth import CurrentSession
from ..config import settings
from ..supabase_client import backend_rpc

router = APIRouter(tags=["Operations"])


def operation(user, w, op, **data):
    return backend_rpc(
        "operations",
        {
            "actor": str(user) if user else None,
            "w": str(w) if w else None,
            "op": op,
            "data": data,
        },
    )


@router.get("/plans")
def plans():
    try:
        sandbox()
    except HTTPException:
        checkout = False
    else:
        checkout = True
    return {
        "plans": backend_rpc("plan_catalog", {}),
        "period": "calendar_month_utc",
        "billing": "sandbox" if checkout else "disabled",
        "commercial_terms": None,
    }


@router.get("/workspaces/{w}/{resource}")
def report(
    w: UUID,
    resource: Literal[
        "analytics", "dashboard", "customers", "conversations", "subscription"
    ],
    session: CurrentSession,
    offset: int = Query(0, ge=0),
):
    result = operation(session.user_id, w, resource, offset=offset)
    if resource in ("analytics", "dashboard"):
        result["limits"] = backend_rpc("plan_catalog", {})[result["plan"]]
    return result


def admin(session):
    if str(session.user_id) not in settings.platform_admins.replace(" ", "").split(","):
        raise HTTPException(403, "Platform administrator required")
    return session.user_id


@router.get("/admin/{resource}")
def platform(
    resource: Literal["users", "businesses", "subscriptions", "audit", "health", "usage"],
    session: CurrentSession,
    offset: int = Query(0, ge=0),
):
    actor = admin(session)
    if resource == "usage":
        return backend_rpc("platform_usage", {"skip_rows": offset})
    return operation(actor, None, "platform." + resource, offset=offset)


@router.post("/admin/businesses/{w}/{action}")
def pause(w: UUID, action: Literal["pause", "resume"], session: CurrentSession):
    return operation(admin(session), w, "platform." + action)


def sandbox():
    key = settings.stripe_test_key
    if not (
        key
        and key.get_secret_value().startswith("sk_test_")
        and settings.stripe_webhook_secret
        and settings.stripe_price_id.startswith("price_")
    ):
        raise HTTPException(503, "Sandbox billing is disabled")
    return key.get_secret_value()


@router.post("/workspaces/{w}/billing/{action}")
def billing(w: UUID, action: Literal["checkout", "cancel"], session: CurrentSession):
    current = operation(session.user_id, w, "subscription")
    key = sandbox()
    try:
        if action == "cancel":
            if not current:
                raise HTTPException(409, "No subscription")
            stripe.Subscription.modify(
                current["subscription"], api_key=key, cancel_at_period_end=True
            )
            return {"cancellation_requested": True}
        if current and current["status"] not in ("canceled", "incomplete_expired"):
            raise HTTPException(409, "Subscription already exists")
        root = settings.frontend_origin + "/?workspace=" + str(w)
        checkout = stripe.checkout.Session.create(
            api_key=key,
            mode="subscription",
            idempotency_key=f"checkout-{w}-{int(time() // 3600)}",
            line_items=[{"price": settings.stripe_price_id, "quantity": 1}],
            subscription_data={"metadata": {"workspace": str(w)}},
            success_url=root + "&checkout=returned",
            cancel_url=root + "&checkout=cancelled",
        )
        return {"url": checkout.url}
    except stripe.StripeError:
        raise HTTPException(502, "Sandbox payment provider unavailable") from None


def process_event(raw, signature):
    key = sandbox()
    try:
        event = stripe.Webhook.construct_event(
            raw, signature, settings.stripe_webhook_secret.get_secret_value()
        )
        if event.livemode or event.type not in {
            "customer.subscription.created",
            "customer.subscription.updated",
            "customer.subscription.deleted",
        }:
            return {"ignored": True}
        # Fetch current state so a delayed event cannot reinstate an expired plan.
        sub = stripe.Subscription.retrieve(event.data.object.id, api_key=key)
        item = sub["items"]["data"][0]
        if sub.livemode or item.price.id != settings.stripe_price_id:
            return {"ignored": True}
        w = UUID(sub.metadata.workspace)
        return operation(
            None,
            w,
            "webhook",
            event=event.id,
            created=event.created,
            subscription=sub.id,
            status=sub.status,
            ending=sub.cancel_at_period_end,
            until=item.current_period_end,
        )
    except (
        stripe.SignatureVerificationError,
        ValueError,
        KeyError,
        IndexError,
        AttributeError,
        TypeError,
    ):
        raise HTTPException(400, "Invalid sandbox event") from None
    except stripe.StripeError:
        raise HTTPException(502, "Cannot verify subscription") from None


@router.post("/billing/webhook")
async def webhook(request: Request):
    return await run_in_threadpool(
        process_event, await request.body(), request.headers.get("stripe-signature", "")
    )
