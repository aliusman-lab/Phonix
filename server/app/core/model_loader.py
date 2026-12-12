"""One-time model lifecycle and in-memory shared model state."""

from dataclasses import dataclass
import logging
import time
from faster_whisper import WhisperModel
import torch
from transformers import Wav2Vec2ForCTC, Wav2Vec2Processor

from app.config import get_settings

logger = logging.getLogger("phonix.models")


@dataclass
class LoadedModels:
    whisper: WhisperModel
    phoneme_processor: Wav2Vec2Processor
    phoneme_model: Wav2Vec2ForCTC
    whisper_load_ms: int
    phoneme_load_ms: int


_models: LoadedModels | None = None
_ready = False


def load_models() -> LoadedModels:
    """Load Whisper and wav2vec2 once, then warm both inference stacks."""
    global _models, _ready
    if _models is not None:
        return _models

    settings = get_settings()
    torch.set_num_threads(settings.TORCH_THREADS)
    torch.set_num_interop_threads(settings.TORCH_THREADS)

    whisper_start = time.perf_counter()
    try:
        whisper = WhisperModel(
            settings.WHISPER_MODEL,
            device="cpu",
            compute_type=settings.WHISPER_COMPUTE_TYPE,
        )
    except Exception as exc:
        raise RuntimeError(
            f"Could not load faster-whisper model '{settings.WHISPER_MODEL}': {exc}"
        ) from exc
    whisper_load_ms = int((time.perf_counter() - whisper_start) * 1000)
    logger.info("Loaded Whisper model %s in %d ms", settings.WHISPER_MODEL, whisper_load_ms)

    phoneme_start = time.perf_counter()
    try:
        processor = Wav2Vec2Processor.from_pretrained(settings.PHONEME_MODEL)
        model = Wav2Vec2ForCTC.from_pretrained(settings.PHONEME_MODEL)
        model.eval()
    except Exception as exc:
        raise RuntimeError(
            f"Could not load wav2vec2 phoneme model '{settings.PHONEME_MODEL}': {exc}"
        ) from exc
    phoneme_load_ms = int((time.perf_counter() - phoneme_start) * 1000)
    logger.info("Loaded phoneme model %s in %d ms", settings.PHONEME_MODEL, phoneme_load_ms)

    # A one-second silence warm-up verifies that both stacks execute end to end.
    import numpy as np
    silence = np.zeros(16000, dtype=np.float32)
    try:
        list(whisper.transcribe(
            silence,
            language="en",
            beam_size=1,
            temperature=0,
            condition_on_previous_text=False,
            vad_filter=True,
        )[0])
        with torch.no_grad():
            inputs = processor(silence, sampling_rate=16000, return_tensors="pt")
            model(inputs.input_values).logits
    except Exception as exc:
        raise RuntimeError(f"Real model warm-up failed: {exc}") from exc

    _models = LoadedModels(
        whisper=whisper,
        phoneme_processor=processor,
        phoneme_model=model,
        whisper_load_ms=whisper_load_ms,
        phoneme_load_ms=phoneme_load_ms,
    )
    _ready = True
    return _models


def get_models() -> LoadedModels:
    """Return loaded models or raise a clear startup/loading error."""
    if _models is None:
        raise RuntimeError("AI models are not loaded. The server may still be starting.")
    return _models


def models_ready() -> bool:
    """Return whether startup warm-up completed successfully."""
    return _ready
