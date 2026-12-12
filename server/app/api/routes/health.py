"""Health check endpoint."""

from fastapi import APIRouter
from app.models.schemas import HealthResponse
from app.services.words import get_all_words
from app.config import get_settings
from app.core.model_loader import models_ready

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    """Return service status, version, model state, and loaded word count."""
    words = get_all_words()
    settings = get_settings()
    ready = settings.SCORING_MODE != "mock" and models_ready()
    return HealthResponse(
        status="ok",
        version="0.2.0",
        models_loaded=ready,
        scoring_mode=settings.SCORING_MODE,
        whisper_model=settings.WHISPER_MODEL,
        phoneme_model=settings.PHONEME_MODEL,
        words_loaded=len(words),
    )
