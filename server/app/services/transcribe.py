"""Faster-Whisper transcription wrapper."""

import re
from dataclasses import dataclass
import numpy as np

from app.core.model_loader import get_models


@dataclass
class TranscriptResult:
    text: str
    avg_logprob: float
    no_speech_prob: float


def normalise_transcript(text: str) -> str:
    """Lowercase text and remove punctuation/separators for gentle comparison."""
    text = text.lower()
    text = re.sub(r"[^a-z0-9']+", " ", text)
    return " ".join(text.split())


def transcribe(samples: np.ndarray) -> TranscriptResult:
    """Transcribe an isolated spoken word conservatively."""
    whisper = get_models().whisper
    segments, info = whisper.transcribe(
        samples,
        language="en",
        beam_size=1,
        temperature=0,
        condition_on_previous_text=False,
        vad_filter=True,
        vad_parameters={
            "threshold": 0.40,
            "min_speech_duration_ms": 80,
            "min_silence_duration_ms": 250,
            "speech_pad_ms": 150,
        },
    )
    segment_list = list(segments)
    text = " ".join(segment.text for segment in segment_list)
    avg_logprob = float(
        sum(getattr(segment, "avg_logprob", 0.0) for segment in segment_list)
        / max(1, len(segment_list))
    )
    no_speech_prob = float(
        sum(getattr(segment, "no_speech_prob", 1.0) for segment in segment_list)
        / max(1, len(segment_list))
    )
    return TranscriptResult(normalise_transcript(text), avg_logprob, no_speech_prob)
