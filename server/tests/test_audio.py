"""Audio helper tests."""

import shutil
import numpy as np
import pytest

from app.services.audio import verify_ffmpeg


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg missing")
def test_tone_features_are_numerically_valid() -> None:
    samples = (np.sin(2 * np.pi * 220 * np.arange(16000) / 16000)).astype(np.float32)
    rms = float(np.sqrt(np.mean(np.square(samples))))
    peak = float(np.max(np.abs(samples)))
    assert 0.0 < rms < 1.0
    assert 0.0 < peak <= 1.0
    assert verify_ffmpeg()


@pytest.mark.skipif(shutil.which("ffmpeg") is None, reason="ffmpeg missing")
def test_silence_has_zero_energy() -> None:
    silence = np.zeros(16000, dtype=np.float32)
    assert float(np.max(np.abs(silence))) == 0.0
