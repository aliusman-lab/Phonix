"""Pydantic v2 request and response schemas for the Phonix API."""

from typing import Literal
from pydantic import BaseModel, Field

SoundId = Literal["th", "r", "s", "sh", "ch", "v", "w", "k", "g"]
WordLevel = Literal["easy", "medium", "hard"]
ScoreLabel = Literal["correct", "close", "try_again"]
MistakeType = Literal["substitution", "deletion", "insertion"]


class Word(BaseModel):
    """Single pronunciation practice word entry."""

    id: str
    word: str
    sound: SoundId
    level: WordLevel
    phonemes: list[str]
    commonMistake: str
    targetPhonemes: list[str]


class WordList(BaseModel):
    """Filtered list of words with total count."""

    words: list[Word]
    total: int


class Mistake(BaseModel):
    """Single phoneme-level pronunciation mistake and feedback tip."""

    expected: str
    spoken: str
    type: MistakeType
    tip: str


class ScoreDetails(BaseModel):
    """Optional stage-level details exposed for debugging and the mobile Details panel."""

    audio_duration_ms: int = 0
    transcript_confidence: float = 0.0
    timings_ms: dict[str, int] = Field(default_factory=dict)
    expected_ipa: list[str] = Field(default_factory=list)
    spoken_ipa: list[str] = Field(default_factory=list)


class ScoreResponse(BaseModel):
    """Pronunciation scoring response returned by POST /score."""

    word: str
    transcript: str
    target_phonemes: list[str]
    spoken_phonemes: list[str]
    score: int = Field(ge=0, le=100)
    label: ScoreLabel
    mistakes: list[Mistake]
    processing_ms: int = Field(ge=0)
    mock: bool
    warnings: list[str] = Field(default_factory=list)
    details: ScoreDetails = Field(default_factory=ScoreDetails)


class TwisterWordResult(BaseModel):
    """Per-word tongue-twister result."""

    word: str
    status: Literal["clear", "unclear", "missing"]
    wrong_sounds: list[str] = Field(default_factory=list)


class TwisterScoreResponse(BaseModel):
    """Tongue-twister scoring response while preserving normal score fields."""

    twister_id: str
    transcript: str
    score: int = Field(ge=0, le=100)
    label: ScoreLabel
    words: list[TwisterWordResult]
    processing_ms: int = Field(ge=0)
    mock: bool
    warnings: list[str] = Field(default_factory=list)


class ErrorDetail(BaseModel):
    """Structured API error payload."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Consistent error envelope returned by all API error handlers."""

    error: ErrorDetail


class HealthResponse(BaseModel):
    """Health check status payload."""

    status: str
    version: str
    models_loaded: bool
    scoring_mode: str = "mock"
    whisper_model: str = ""
    phoneme_model: str = ""
    words_loaded: int
