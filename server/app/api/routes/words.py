"""Word catalog endpoints."""

from fastapi import APIRouter, Query
from app.errors import ApiError
from app.models.schemas import SoundId, Word, WordLevel, WordList
from app.services.words import filter_words, get_word_by_id

router = APIRouter(prefix="/words", tags=["words"])


@router.get("", response_model=WordList)
def list_words(
    sound: SoundId | None = Query(default=None),
    level: WordLevel | None = Query(default=None),
) -> WordList:
    """Return all practice words optionally filtered by sound and level."""
    matched = filter_words(sound=sound, level=level)
    return WordList(words=matched, total=len(matched))


@router.get("/{word_id}", response_model=Word)
def read_word(word_id: str) -> Word:
    """Return a single word entry by ID or raise a 404 ApiError."""
    word = get_word_by_id(word_id)
    if word is None:
        raise ApiError(
            status_code=404,
            code="word_not_found",
            message=f"Word '{word_id}' was not found.",
        )
    return word
