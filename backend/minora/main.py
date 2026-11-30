from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.minora.db import models  # noqa: F401 - register SQLAlchemy models
from backend.minora.config import get_settings
from backend.minora.database import Base, engine
from backend.minora.api.routes import analytics, datasets, health, models


@asynccontextmanager
async def lifespan(_: FastAPI):
    settings = get_settings()
    settings.datasets_dir.mkdir(parents=True, exist_ok=True)
    settings.model_dir.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="MINORA API", version="0.1.0", description="Local-first tabular machine-learning workspace", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=get_settings().allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(health.router, prefix="/api")
app.include_router(datasets.router, prefix="/api")
app.include_router(models.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")


@app.get("/")
def root():
    return {"name": "MINORA", "api": "/docs", "status": "ready"}
