from unittest.mock import patch
from uuid import uuid4

import numpy as np
import pytest
from fastapi import HTTPException

from backend.app.ai_service import answer_question
from backend.app.auth import Session


@pytest.mark.parametrize("member", [True, False])
def test_authenticated_search(member):
    workspace = uuid4()
    session = Session(user_id=uuid4(), access_token="fake")
    with (patch("backend.app.ai_service.backend_rpc") as reserve,
          patch("backend.app.workspace_access.workspace_request") as lookup,
          patch("backend.app.workspace_access.backend_rpc") as rpc,
          patch("ai.retrieve.embed", return_value=np.zeros((1, 384))),
          patch("ai.generate.dotenv_values", return_value={"AI_PROVIDER": "disabled"})):
        lookup.return_value.json.return_value = [{"role": "customer"}] if member else []
        rpc.return_value = [{"workspace_id": str(workspace), "document_id": "doc",
                             "filename": "north.pdf", "page_number": 2, "score": 0.75,
                             "content": "Returns allowed within 14 days."}]
        if not member:
            with pytest.raises(HTTPException) as error:
                answer_question(session, workspace, "When can I return?")
            assert error.value.status_code == 403
            reserve.assert_not_called()
            rpc.assert_not_called()
            return
        result = answer_question(session, workspace, "When can I return?")
        reserve.assert_called_once_with("reserve_question", {"w":str(workspace),"actor":str(session.user_id)})
        assert result["mode"] == "excerpt"
        assert result["sources"][0]["page"] == 2
        assert rpc.call_args.args[1]["p_user_id"] == str(session.user_id)
