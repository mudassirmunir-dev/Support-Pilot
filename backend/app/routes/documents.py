from uuid import UUID, uuid4

from fastapi import APIRouter, File, HTTPException, UploadFile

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
def list_documents(workspace_id: UUID, session: CurrentSession):
    require_workspace_owner(session, workspace_id)

    return workspace_request(
        session,
        "GET",
        "documents",
        params={
            "select": "id,filename,status",
            "workspace_id": f"eq.{workspace_id}",
            "order": "created_at.desc,id",
        },
    ).json()


@router.post("", status_code=201)
def upload_document(
    workspace_id: UUID,
    session: CurrentSession,
    file: UploadFile = File(...),
):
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
    except ValueError:
        raise HTTPException(422, "Upload a readable text PDF with a filename") from None

    return backend_rpc(
        "save_indexed_document",
        {
            "p_user_id": str(session.user_id),
            "p_workspace_id": str(workspace_id),
            "p_document_id": document_id,
            "p_filename": filename,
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
