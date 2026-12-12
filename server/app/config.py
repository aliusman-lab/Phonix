"""Application configuration loaded from environment variables."""

from functools import lru_cache
import os
from pathlib import Path
from typing import Literal
from pydantic_settings import BaseSettings, SettingsConfigDict

SERVER_ROOT = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Runtime settings for the Phonix FastAPI server."""

    ALLOWED_ORIGINS: str = "*"
    MAX_AUDIO_SECONDS: int = 6
    MAX_AUDIO_BYTES: int = 5 * 1024 * 1024
    SCORING_MODE: Literal["real", "mock"] = "real"
    WHISPER_MODEL: str = "base.en"
    WHISPER_COMPUTE_TYPE: str = "int8"
    PHONEME_MODEL: str = "facebook/wav2vec2-lv-60-espeak-cv-ft"
    CORRECT_THRESHOLD: int = 85
    CLOSE_THRESHOLD: int = 60
    TARGET_SOUND_WEIGHT: float = 0.50
    WHOLE_WORD_WEIGHT: float = 0.35
    TRANSCRIPT_WEIGHT: float = 0.15
    MAX_CONCURRENT_SCORES: int = 1
    TORCH_THREADS: int = min(4, os.cpu_count() or 1)
    SAVE_DEBUG_AUDIO: bool = False
    APP_ENV: str = "development"
    LOG_LEVEL: str = "INFO"

    model_config = SettingsConfigDict(
        env_file=str(SERVER_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        """Parse comma-separated CORS origins into a clean list."""
        raw = self.ALLOWED_ORIGINS.strip()
        if not raw or raw == "*":
            return ["*"]
        return [origin.strip() for origin in raw.split(",") if origin.strip()]


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the cached application settings instance."""
    return Settings()
