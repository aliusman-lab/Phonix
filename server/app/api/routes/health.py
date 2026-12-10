"""Health check endpoint."""

from fastapi import APIRouter
from app.models.schemas import HealthResponse
from app.services.words import get_all_words

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def get_health() -> HealthResponse:
    """Return service status, version, model state, and loaded word count."""
    words = get_all_words()
    return HealthResponse(
        status="ok",
        version="0.1.0",
        models_loaded=False,
        words_loaded=len(words),
    )
