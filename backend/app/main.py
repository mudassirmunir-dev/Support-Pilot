# code for fast api and supabase connection written by Huzaifa

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .routes import business, operations
from .routes import chat, documents, tickets, users, workspaces
from .supabase_client import check_supabase_api

app = FastAPI(
    title="SupportPilot API",
    description="Backend API for AI-powered customer support",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        settings.frontend_origin,
        *filter(None, settings.guest_origins.split(",")),
    ],
    allow_methods=["GET", "POST", "PATCH", "DELETE", "PUT"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(business.router)
app.include_router(users.router)
app.include_router(workspaces.router)
app.include_router(documents.router)
app.include_router(chat.router)
app.include_router(tickets.router)
app.include_router(operations.router)


@app.get("/")
def home():
    return {"message": "Welcome to SupportPilot API", "status": "running"}


@app.get("/health")
def health_check():
    return {"status": "healthy"}


@app.get("/health/supabase")
def supabase_health():
    if not check_supabase_api():
        raise HTTPException(status_code=503, detail="Supabase API unavailable")
    return {"supabase_api": "reachable"}
