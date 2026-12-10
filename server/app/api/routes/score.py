"""Pronunciation scoring endpoint (Phase 3 deterministic mock)."""

from pathlib import Path
import time
from fastapi import APIRouter, File, Form, UploadFile
from app.config import get_settings
from app.errors import ApiError
from app.models.schemas import Mistake, ScoreResponse
from app.services.tips import get_tip
from app.services.words import get_word_by_id

router = APIRouter(tags=["score"])

ALLOWED_EXTENSIONS = {
    ".wav",
    ".m4a",
    ".mp4",
    ".aac",
    ".3gp",
    ".caf",
    ".webm",
    ".ogg",
    ".mp3",
}

ALLOWED_CONTENT_TYPES = {
    "audio/wav",
    "audio/x-wav",
    "audio/wave",
    "audio/vnd.wave",
    "audio/m4a",
    "audio/x-m4a",
    "audio/mp4",
    "video/mp4",
    "audio/aac",
    "audio/3gpp",
    "video/3gpp",
    "audio/x-caf",
    "audio/caf",
    "audio/webm",
    "audio/ogg",
    "application/ogg",
    "audio/mpeg",
    "audio/mp3",
}

GENERIC_BINARY_TYPES = {"application/octet-stream", ""}

MOCK_CONFUSIONS: dict[str, str] = {
    "TH": "T",
    "DH": "D",
    "R": "W",
    "ER": "AH",
    "S": "TH",
    "SH": "S",
    "CH": "SH",
    "V": "W",
    "W": "V",
    "K": "G",
    "G": "K",
}


def _validate_audio_type(audio: UploadFile) -> None:
    """Validate audio file MIME type or filename extension."""
    content_type = (audio.content_type or "").split(";")[0].strip().lower()
    suffix = Path(audio.filename or "").suffix.lower()

    if content_type in ALLOWED_CONTENT_TYPES or content_type.startswith("audio/"):
        return

    if content_type in GENERIC_BINARY_TYPES and suffix in ALLOWED_EXTENSIONS:
        return

    if not content_type and suffix in ALLOWED_EXTENSIONS:
        return

    raise ApiError(
        status_code=415,
        code="unsupported_media_type",
        message=(
            "Unsupported audio format. Accepted formats: wav, m4a, mp4, aac, "
            "3gp, caf, webm, ogg, mp3."
        ),
    )


@router.post("/score", response_model=ScoreResponse)
async def score_pronunciation(
    audio: UploadFile | None = File(default=None),
    word_id: str = Form(...),
) -> ScoreResponse:
    """Validate audio upload and return a deterministic mock ScoreResponse."""
    start_time = time.perf_counter()
    settings = get_settings()

    word = get_word_by_id(word_id.strip())
    if word is None:
        raise ApiError(
            status_code=404,
            code="word_not_found",
            message=f"Word '{word_id}' was not found.",
        )

    if audio is None:
        raise ApiError(
            status_code=400,
            code="missing_audio",
            message="An audio file is required.",
        )

    _validate_audio_type(audio)

    raw_bytes = await audio.read()
    if len(raw_bytes) == 0:
        raise ApiError(
            status_code=400,
            code="empty_audio",
            message="The uploaded audio file is empty.",
        )

    if len(raw_bytes) > settings.MAX_AUDIO_BYTES:
        raise ApiError(
            status_code=413,
            code="audio_too_large",
            message=(
                f"Audio file exceeds maximum allowed size of "
                f"{settings.MAX_AUDIO_BYTES} bytes."
            ),
        )

    # TODO(phase-5): replace with real Whisper + wav2vec2 scoring.
    target_phonemes = list(word.phonemes)
    spoken_phonemes = list(word.phonemes)
    mistakes: list[Mistake] = []

    if len(word.word) % 2 == 1 and word.targetPhonemes:
        expected_phoneme = word.targetPhonemes[0]
        spoken_phoneme = MOCK_CONFUSIONS.get(expected_phoneme, "T")
        if expected_phoneme in spoken_phonemes:
            idx = spoken_phonemes.index(expected_phoneme)
            spoken_phonemes[idx] = spoken_phoneme

        mistakes.append(
            Mistake(
                expected=expected_phoneme,
                spoken=spoken_phoneme,
                type="substitution",
                tip=get_tip(expected_phoneme, spoken_phoneme, word.sound),
            )
        )
        score = 74
        label = "close"
    else:
        score = 94
        label = "correct"

    processing_ms = max(1, int((time.perf_counter() - start_time) * 1000))

    return ScoreResponse(
        word=word.word,
        transcript=word.word,
        target_phonemes=target_phonemes,
        spoken_phonemes=spoken_phonemes,
        score=score,
        label=label,
        mistakes=mistakes,
        processing_ms=processing_ms,
        mock=True,
    )
