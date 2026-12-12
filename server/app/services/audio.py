"""Audio conversion and conservative upload validation helpers."""

from dataclasses import dataclass
from pathlib import Path
import subprocess
import tempfile
import shutil

import numpy as np
import soundfile as sf

from app.config import get_settings


@dataclass
class ConvertedAudio:
    samples: np.ndarray
    duration_ms: int
    rms: float
    peak: float
    warnings: list[str]
    trimmed: bool


def verify_ffmpeg() -> str:
    """Verify ffmpeg exists and return its executable path."""
    path = shutil.which("ffmpeg")
    if not path:
        raise RuntimeError("ffmpeg was not found on PATH. Install ffmpeg and restart the server.")
    return path


def verify_duration(raw_path: Path) -> float:
    """Return container duration in seconds using ffprobe."""
    ffprobe = shutil.which("ffprobe")
    if not ffprobe:
        raise RuntimeError("ffprobe was not found on PATH. Install FFmpeg tools and restart.")
    result = subprocess.run(
        [
            ffprobe, "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(raw_path),
        ],
        capture_output=True,
        text=True,
        timeout=10,
        check=False,
    )
    if result.returncode != 0:
        raise ValueError("The uploaded audio duration could not be read.")
    try:
        return float(result.stdout.strip())
    except ValueError as exc:
        raise ValueError("The uploaded audio duration could not be determined.") from exc


def convert_upload(raw_path: Path) -> ConvertedAudio:
    """Convert an uploaded file to 16 kHz mono float32 with ffmpeg."""
    settings = get_settings()
    temp_dir = tempfile.TemporaryDirectory(prefix="phonix_audio_")
    temp_root = Path(temp_dir.name)
    wav_path = temp_root / "converted.wav"
    try:
        verify_ffmpeg()
        result = subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y",
                "-i", str(raw_path),
                "-ac", "1", "-ar", "16000", "-t",
                str(settings.MAX_AUDIO_SECONDS + 1),
                str(wav_path),
            ],
            capture_output=True,
            timeout=20,
            check=False,
        )
        if result.returncode != 0:
            raise ValueError("The uploaded audio could not be decoded by ffmpeg.")

        samples, sample_rate = sf.read(wav_path, dtype="float32", always_2d=False)
        samples = np.asarray(samples, dtype=np.float32).reshape(-1)
        if sample_rate != 16000:
            raise ValueError("Audio conversion did not produce 16 kHz samples.")
        duration = len(samples) / sample_rate
        if duration > settings.MAX_AUDIO_SECONDS + 1:
            raise ValueError("Audio exceeds the allowed duration.")

        rms = float(np.sqrt(np.mean(np.square(samples))) if samples.size else 0.0)
        peak = float(np.max(np.abs(samples)) if samples.size else 0.0)
        warnings: list[str] = []

        if peak >= 0.98:
            warnings.append("clipped")

        frame = int(0.02 * sample_rate)
        if frame > 0 and samples.size:
            padding = int(0.15 * sample_rate)
            energies = np.convolve(
                np.square(samples),
                np.ones(frame, dtype=np.float32) / frame,
                mode="valid",
            )
            threshold = max(1e-5, rms * 0.18)
            active = np.flatnonzero(energies > threshold)
            if active.size:
                start = max(0, int(active[0]) - padding)
                end = min(samples.size, int(active[-1] + frame) + padding)
                trimmed = samples[start:end]
            else:
                trimmed = np.array([], dtype=np.float32)
        else:
            trimmed = np.array([], dtype=np.float32)

        trimmed_rms = float(
            np.sqrt(np.mean(np.square(trimmed))) if trimmed.size else 0.0
        )
        trimmed_peak = float(np.max(np.abs(trimmed)) if trimmed.size else 0.0)
        trimmed_duration = len(trimmed) / sample_rate

        if not trimmed.size or trimmed_rms < 0.002:
            warnings.append("no_speech")
        elif trimmed_rms < 0.012:
            warnings.append("too_quiet")
        if trimmed_duration < 0.30:
            warnings.append("too_short")

        if trimmed_peak > 0:
            samples = trimmed * min(1.0, 0.95 / trimmed_peak)
        else:
            samples = trimmed

        converted = ConvertedAudio(
            samples=samples.astype(np.float32),
            duration_ms=int(trimmed_duration * 1000),
            rms=trimmed_rms,
            peak=trimmed_peak,
            warnings=warnings,
            trimmed=bool(trimmed.size),
        )
        temp_dir.cleanup()
        return converted
    finally:
        pass
