"""
main.py — Iqra FastAPI Backend
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import databases

from api.routes import identify, verses
from api.config import DATABASE_URL


database = databases.Database(DATABASE_URL)


@asynccontextmanager
async def lifespan(app: FastAPI):
    await database.connect()
    yield
    await database.disconnect()


app = FastAPI(
    title="Iqra API",
    description="Audio fingerprint-based Quran recitation identification",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(identify.router, prefix="/api/v1")
app.include_router(verses.router, prefix="/api/v1")

# Make db available to routes
app.state.database = database


@app.get("/health")
async def health():
    return {"status": "ok", "service": "Iqra"}
