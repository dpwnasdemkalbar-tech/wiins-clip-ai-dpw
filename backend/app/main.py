import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

APP_NAME = "Wiin's-Clip AI"

app = FastAPI(
    title=APP_NAME,
    description="API for AI-assisted YouTube highlight discovery.",
    version="0.1.0",
)

origins = [
    item.strip()
    for item in os.getenv("FRONTEND_ORIGINS", "http://localhost:5173").split(",")
    if item.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

class HealthResponse(BaseModel):
    ok: bool
    app: str
    version: str

@app.get("/", response_model=HealthResponse)
def root():
    return HealthResponse(ok=True, app=APP_NAME, version="0.1.0")

@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(ok=True, app=APP_NAME, version="0.1.0")
