from hashlib import sha256
from uuid import UUID, uuid4

from fastapi import APIRouter, File, HTTPException, Query, UploadFile

from ai.index import index_pdf
from ai.ingest import MAX_BYTES

from ..auth import CurrentSession
from ..supabase_client import backend_rpc, workspace_request
from ..workspace_access import require_workspace_owner

router = APIRouter(
    prefix="/workspaces/{workspace_id}/documents",
    tags=["Documents"],
)


@router.get("")
def list_documents(
    workspace_id: UUID, session: CurrentSession,
    offset: int = Query(0, ge=0), limit: int = Query(1000, ge=1, le=1000),
):
    require_workspace_owner(session, workspace_id)

    return workspace_request(
        session,
        "GET",
        "documents",
        params={
            "select": "id,filename,status",
            "workspace_id": f"eq.{workspace_id}",
            "order": "created_at.desc,id", "offset": str(offset), "limit": str(limit),
        },
    ).json()


@router.post("", status_code=201)
def upload_document(
    workspace_id: UUID,
    session: CurrentSession,
    file: UploadFile = File(...),
):
    return _publish(workspace_id, session, file, None)


@router.put("/{document_id}")
def replace_document(workspace_id: UUID, document_id: UUID, session: CurrentSession,
                     file: UploadFile = File(...)):
    return _publish(workspace_id, session, file, document_id)


def _publish(workspace_id: UUID, session: CurrentSession, file: UploadFile, replace_id: UUID | None):
    require_workspace_owner(session, workspace_id)

    pdf_bytes = file.file.read(MAX_BYTES + 1)
    if len(pdf_bytes) > MAX_BYTES:
        raise HTTPException(413, "PDF must be 5 MB or smaller")
    if not pdf_bytes:
        raise HTTPException(422, "PDF is empty")

    document_id = str(uuid4())
    filename = (file.filename or "policy.pdf").strip()
    try:
        indexed = index_pdf(
            pdf_bytes, workspace_id=str(workspace_id), document_id=document_id, file=filename
        )
    except TimeoutError as exc:
        raise HTTPException(503, str(exc)) from None
    except ValueError as exc:
        raise HTTPException(422, str(exc)) from None

    return backend_rpc(
        "publish_policy",
        {
            "p_user_id": str(session.user_id),
            "p_workspace_id": str(workspace_id),
            "p_document_id": document_id,
            "p_filename": filename,
            "p_previous": str(replace_id) if replace_id else None,
            "p_hash": sha256(pdf_bytes).hexdigest(),
            "p_chunks": [
                {
                    "page_number": chunk.passage.page,
                    "content": chunk.passage.text,
                    "embedding": chunk.embedding,
                }
                for chunk in indexed
            ],
        },
    )


@router.delete("/{document_id}")
def remove_document(workspace_id: UUID, document_id: UUID, session: CurrentSession):
    require_workspace_owner(session, workspace_id)
    return backend_rpc("remove_policy", {
        "p_user_id": str(session.user_id), "p_workspace_id": str(workspace_id),
        "p_document_id": str(document_id),
    })
