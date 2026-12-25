"""Run the UI, API and optional delivery loop together on Railway."""
import asyncio
from contextlib import asynccontextmanager, suppress
import logging
import os
from pathlib import Path

from fastapi import FastAPI, Request
from starlette.exceptions import HTTPException
from starlette.responses import PlainTextResponse
from starlette.staticfiles import StaticFiles
import uvicorn

from .config import settings
from .main import app as api
from .mail import drain
from .supabase_client import backend_rpc


async def deliver():
    while True:
        try:
            await asyncio.to_thread(backend_rpc, "prune_sessions", {})
            await asyncio.to_thread(drain)
        except Exception as error:
            logging.warning("Delivery loop failed (%s)", type(error).__name__)
        await asyncio.sleep(60)


@asynccontextmanager
async def lifespan(app):
    worker = asyncio.create_task(deliver()) if settings.mail_mode == "resend" else None
    try:
        yield
    finally:
        if worker:
            worker.cancel()
            with suppress(asyncio.CancelledError):
                await worker


class Site(StaticFiles):
    async def get_response(self, path, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as error:
            if error.status_code != 404 or Path(path).suffix:
                raise
            return await super().get_response("index.html", scope)


def create_app(public):
    app = FastAPI(lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)

    @app.middleware("http")
    async def headers(request: Request, call_next):
        if request.method in {"POST", "PUT", "PATCH"}:
            length = request.headers.get("content-length", "")
            if not length.isdigit() or len(length) > 12:
                return PlainTextResponse("Content-Length required", 411)
            if int(length) > 6 * 1024 * 1024:
                return PlainTextResponse("Request too large", 413)
        response = await call_next(request)
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["X-Content-Type-Options"] = "nosniff"
        return response

    app.mount("/api", api)
    app.mount("/", Site(directory=public, html=True))
    return app


if __name__ == "__main__":
    uvicorn.run(create_app("/srv/public"), host="0.0.0.0", port=int(os.getenv("PORT", "8000")))
