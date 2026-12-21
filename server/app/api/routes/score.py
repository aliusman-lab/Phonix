"""Pronunciation scoring endpoint."""

import asyncio
from datetime import datetime, timezone
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
from fastapi import APIRouter, File, Form, UploadFile

from app.config import get_settings
from app.errors import ApiError
from app.models.schemas import (
    Mistake,
    ScoreDetails,
    ScoreResponse,
    TwisterScoreResponse,
    TwisterWordResult,
)
from app.services.audio import ConvertedAudio, convert_upload, verify_duration
from app.services.phonemes import arpabet_to_ipa, recognise_phonemes
from app.services.scoring import score_pronunciation
from app.services.tips import get_tip
from app.services.transcribe import transcribe
from app.services.words import get_word_by_id
from app.services.twisters import get_twister
from app.services.transcribe import normalise_transcript

router = APIRouter(tags=["score"])

ALLOWED_EXTENSIONS = {
    ".wav", ".m4a", ".mp4", ".aac", ".3gp", ".caf",
    ".webm", ".ogg", ".mp3",
}
ALLOWED_CONTENT_TYPES = {
    "audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave",
    "audio/m4a", "audio/x-m4a", "audio/mp4", "video/mp4",
    "audio/aac", "audio/3gpp", "video/3gpp", "audio/x-caf",
    "audio/caf", "audio/webm", "audio/ogg", "application/ogg",
    "audio/mpeg", "audio/mp3",
}
GENERIC_BINARY_TYPES = {"application/octet-stream", ""}

_score_semaphore: asyncio.Semaphore | None = None
_semaphore_loop: asyncio.AbstractEventLoop | None = None


def _get_semaphore() -> asyncio.Semaphore:
    """Create an event-loop-bound semaphore once on the active loop."""
    global _score_semaphore, _semaphore_loop
    loop = asyncio.get_running_loop()
    if _score_semaphore is None or _semaphore_loop is not loop:
        _score_semaphore = asyncio.Semaphore(get_settings().MAX_CONCURRENT_SCORES)
        _semaphore_loop = loop
    return _score_semaphore


def _validate_audio_type(audio: UploadFile) -> None:
    content_type = (audio.content_type or "").split(";")[0].strip().lower()
    suffix = Path(audio.filename or "").suffix.lower()
    if content_type in ALLOWED_CONTENT_TYPES or content_type.startswith("audio/"):
        return
    if content_type in GENERIC_BINARY_TYPES and suffix in ALLOWED_EXTENSIONS:
        return
    if not content_type and suffix in ALLOWED_EXTENSIONS:
        return
    raise ApiError(
        415, "unsupported_media_type",
        "Unsupported audio format. Accepted formats: wav, m4a, mp4, aac, 3gp, caf, webm, ogg, mp3.",
    )


def _mock_result(word_id: str) -> ScoreResponse:
    word = get_word_by_id(word_id)
    if word is None:
        raise ApiError(404, "word_not_found", f"Word '{word_id}' was not found.")
    target = list(word.phonemes)
    spoken = list(word.phonemes)
    mistakes: list[Mistake] = []
    if len(word.word) % 2 == 1 and word.targetPhonemes:
        expected = word.targetPhonemes[0]
        confusions = {
            "TH": "T", "DH": "D", "R": "W", "ER": "AH",
            "S": "TH", "SH": "S", "CH": "SH", "V": "W",
            "W": "V", "K": "G", "G": "K",
        }
        spoken_value = confusions.get(expected, "T")
        if expected in spoken:
            spoken[spoken.index(expected)] = spoken_value
        mistakes.append(Mistake(
            expected=expected, spoken=spoken_value, type="substitution",
            tip=get_tip(expected, spoken_value, word.sound),
        ))
        score, label = 74, "close"
    else:
        score, label = 94, "correct"
    return ScoreResponse(
        word=word.word, transcript=word.word,
        target_phonemes=target, spoken_phonemes=spoken,
        score=score, label=label, mistakes=mistakes,
        processing_ms=1, mock=True, warnings=[],
        details=ScoreDetails(expected_ipa=arpabet_to_ipa(target),
                             spoken_ipa=arpabet_to_ipa(spoken)),
    )


@router.post("/score", response_model=ScoreResponse)
async def score_pronunciation_endpoint(
    audio: UploadFile | None = File(default=None),
    word_id: str = Form(...),
) -> ScoreResponse:
    """Validate, convert, and score one pronunciation upload."""
    start = time.perf_counter()
    settings = get_settings()
    word = get_word_by_id(word_id.strip())
    if word is None:
        raise ApiError(404, "word_not_found", f"Word '{word_id}' was not found.")
    if audio is None:
        raise ApiError(400, "missing_audio", "An audio file is required.")
    _validate_audio_type(audio)

    raw_bytes = await audio.read()
    if not raw_bytes:
        raise ApiError(400, "empty_audio", "The uploaded audio file is empty.")
    if len(raw_bytes) > settings.MAX_AUDIO_BYTES:
        raise ApiError(
            413, "audio_too_large",
            f"Audio file exceeds maximum allowed size of {settings.MAX_AUDIO_BYTES} bytes.",
        )

    if settings.SCORING_MODE == "mock":
        return _mock_result(word.id)

    suffix = Path(audio.filename or "").suffix.lower() or ".wav"
    raw_temp: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix, prefix="phonix_upload_", delete=False
        ) as temp:
            temp.write(raw_bytes)
            raw_temp = Path(temp.name)

        if settings.SAVE_DEBUG_AUDIO:
            debug_dir = Path(__file__).resolve().parents[3] / "debug_uploads"
            debug_dir.mkdir(parents=True, exist_ok=True)
            stamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S_%f")
            safe_id = "".join(c for c in word.id if c.isalnum() or c in "-_")
            shutil.copyfile(raw_temp, debug_dir / f"{stamp}_{safe_id}{suffix}")

        convert_start = time.perf_counter()
        try:
            duration_seconds = verify_duration(raw_temp)
            if duration_seconds > settings.MAX_AUDIO_SECONDS + 1:
                raise ApiError(
                    400, "audio_too_long",
                    f"Audio must be no longer than {settings.MAX_AUDIO_SECONDS + 1} seconds.",
                )
            converted: ConvertedAudio = convert_upload(raw_temp)
        except subprocess.TimeoutExpired:
            raise ApiError(504, "audio_timeout", "Audio conversion timed out. Try a shorter recording.")
        except ValueError as exc:
            raise ApiError(400, "invalid_audio", str(exc))
        convert_ms = int((time.perf_counter() - convert_start) * 1000)

        if "no_speech" in converted.warnings:
            total_ms = int((time.perf_counter() - start) * 1000)
            return ScoreResponse(
                word=word.word,
                transcript="",
                target_phonemes=list(word.phonemes),
                spoken_phonemes=[],
                score=0,
                label="try_again",
                mistakes=[],
                processing_ms=max(1, total_ms),
                mock=False,
                warnings=["no_speech"],
                details=ScoreDetails(
                    audio_duration_ms=converted.duration_ms,
                    transcript_confidence=0.0,
                    timings_ms={"convert": convert_ms},
                    expected_ipa=arpabet_to_ipa(list(word.phonemes)),
                    spoken_ipa=[],
                ),
            )

        semaphore = _get_semaphore()
        acquired = False
        try:
            await asyncio.wait_for(semaphore.acquire(), timeout=20.0)
            acquired = True
        except asyncio.TimeoutError:
            raise ApiError(
                503, "server_busy",
                "The server is busy, try again in a moment.",
            )

        try:
            whisper_start = time.perf_counter()
            transcript = await asyncio.to_thread(transcribe, converted.samples)
            whisper_ms = int((time.perf_counter() - whisper_start) * 1000)

            phoneme_start = time.perf_counter()
            spoken = await asyncio.to_thread(recognise_phonemes, converted.samples)
            phoneme_ms = int((time.perf_counter() - phoneme_start) * 1000)

            score_start = time.perf_counter()
            score, label, mistakes, operations = score_pronunciation(
                expected=list(word.phonemes),
                spoken=spoken,
                transcript=transcript.text,
                target_phonemes=list(word.targetPhonemes),
                word=word.word,
                correct_threshold=settings.CORRECT_THRESHOLD,
                close_threshold=settings.CLOSE_THRESHOLD,
                target_weight=settings.TARGET_SOUND_WEIGHT,
                whole_word_weight=settings.WHOLE_WORD_WEIGHT,
                transcript_weight=settings.TRANSCRIPT_WEIGHT,
            )
            score_ms = int((time.perf_counter() - score_start) * 1000)
            total_ms = int((time.perf_counter() - start) * 1000)

            if mistakes:
                # Mistakes are already target-sound-first and capped at three.
                pass

            logger = __import__("logging").getLogger("phonix.api")
            logger.info(
                "score word=%s score=%d label=%s convert_ms=%d whisper_ms=%d phoneme_ms=%d score_ms=%d total_ms=%d",
                word.id, score, label, convert_ms, whisper_ms, phoneme_ms, score_ms, total_ms,
            )
            return ScoreResponse(
                word=word.word,
                transcript=transcript.text,
                target_phonemes=list(word.phonemes),
                spoken_phonemes=spoken,
                score=score,
                label=label,
                mistakes=mistakes,
                processing_ms=max(1, total_ms),
                mock=False,
                warnings=converted.warnings,
                details=ScoreDetails(
                    audio_duration_ms=converted.duration_ms,
                    transcript_confidence=max(
                        0.0, min(1.0, 1.0 - transcript.no_speech_prob)
                    ),
                    timings_ms={
                        "convert": convert_ms,
                        "whisper": whisper_ms,
                        "phoneme": phoneme_ms,
                        "score": score_ms,
                    },
                    expected_ipa=arpabet_to_ipa(list(word.phonemes)),
                    spoken_ipa=arpabet_to_ipa(spoken),
                ),
            )
        finally:
            if acquired:
                semaphore.release()
    finally:
        if raw_temp is not None:
            raw_temp.unlink(missing_ok=True)


@router.post("/score/twister", response_model=TwisterScoreResponse)
async def score_twister_endpoint(
    audio: UploadFile | None = File(default=None),
    twister_id: str = Form(...),
) -> TwisterScoreResponse:
    """Score a tongue twister with lenient whole-line and per-word results."""
    start = time.perf_counter()
    twister = get_twister(twister_id.strip())
    if twister is None:
        raise ApiError(404, "twister_not_found", f"Twister '{twister_id}' was not found.")
    if audio is None:
        raise ApiError(400, "missing_audio", "An audio file is required.")
    _validate_audio_type(audio)
    raw_bytes = await audio.read()
    if not raw_bytes:
        raise ApiError(400, "empty_audio", "The uploaded audio file is empty.")

    text = str(twister["text"])
    expected_words = normalise_transcript(text).split()
    settings = get_settings()
    if settings.SCORING_MODE == "mock":
        words = [
            TwisterWordResult(word=word, status="clear", wrong_sounds=[])
            for word in text.split()
        ]
        return TwisterScoreResponse(
            twister_id=str(twister["id"]),
            transcript=text,
            score=94,
            label="correct",
            words=words,
            processing_ms=1,
            mock=True,
            warnings=[],
        )

    suffix = Path(audio.filename or "").suffix.lower() or ".wav"
    raw_temp: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            suffix=suffix, prefix="phonix_twister_", delete=False
        ) as temp:
            temp.write(raw_bytes)
            raw_temp = Path(temp.name)
        try:
            duration_seconds = verify_duration(raw_temp)
            if duration_seconds > 12 + 1:
                raise ApiError(400, "audio_too_long", "Audio must be no longer than 12 seconds.")
            converted = convert_upload(raw_temp)
        except subprocess.TimeoutExpired:
            raise ApiError(504, "audio_timeout", "Audio conversion timed out.")
        except ValueError as exc:
            raise ApiError(400, "invalid_audio", str(exc))

        transcript = await asyncio.to_thread(transcribe, converted.samples)
        await asyncio.to_thread(recognise_phonemes, converted.samples)
        spoken_words = normalise_transcript(transcript.text).split()
        word_results: list[TwisterWordResult] = []
        for index, expected_word in enumerate(expected_words):
            spoken_word = spoken_words[index] if index < len(spoken_words) else None
            if spoken_word is None:
                status = "missing"
                wrong_sounds = list(twister.get("targetSounds", []))
            elif spoken_word == expected_word:
                status = "clear"
                wrong_sounds = []
            else:
                status = "unclear"
                wrong_sounds = list(twister.get("targetSounds", []))
            word_results.append(
                TwisterWordResult(
                    word=expected_word,
                    status=status,
                    wrong_sounds=wrong_sounds,
                )
            )

        clear_count = sum(result.status == "clear" for result in word_results)
        score = round((clear_count / max(1, len(word_results))) * 100)
        label = "correct" if score >= 80 else "close" if score >= 55 else "try_again"
        warnings = list(converted.warnings)
        if len(spoken_words) < max(1, len(expected_words) * 0.55):
            warnings.append("audio_may_be_cut_short")
        return TwisterScoreResponse(
            twister_id=str(twister["id"]),
            transcript=transcript.text,
            score=score,
            label=label,
            words=word_results,
            processing_ms=max(1, int((time.perf_counter() - start) * 1000)),
            mock=False,
            warnings=warnings,
        )
    finally:
        if raw_temp is not None:
            raw_temp.unlink(missing_ok=True)
