"""Tip lookup service for sound instructions and phoneme confusion feedback."""

import json
from pathlib import Path
from typing import TypedDict

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
TIPS_PATH = DATA_DIR / "tips.json"

GENERIC_TIP = (
    "Listen carefully to the example, slow down, and say each sound clearly."
)

PHONEME_TO_SOUND: dict[str, str] = {
    "TH": "th",
    "DH": "th",
    "R": "r",
    "ER": "r",
    "S": "s",
    "SH": "sh",
    "CH": "ch",
    "V": "v",
    "W": "w",
    "K": "k",
    "G": "g",
}


class SoundTip(TypedDict):
    """Tip entry for a target sound group."""

    title: str
    instruction: str


class TipsCatalog(TypedDict):
    """In-memory structure loaded from tips.json."""

    sounds: dict[str, SoundTip]
    confusions: dict[str, str]


_tips_catalog: TipsCatalog | None = None


def load_tips(path: Path = TIPS_PATH) -> TipsCatalog:
    """Load and validate tips.json from disk into memory."""
    global _tips_catalog

    if not path.exists():
        raise FileNotFoundError(f"Tips data file not found: {path}")

    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, dict) or "sounds" not in raw or "confusions" not in raw:
        raise ValueError(f"Invalid tips.json structure in {path}")

    sounds = raw["sounds"]
    confusions = raw["confusions"]
    if not isinstance(sounds, dict) or not isinstance(confusions, dict):
        raise ValueError(f"Invalid 'sounds' or 'confusions' mapping in {path}")

    _tips_catalog = {
        "sounds": {
            str(k): {
                "title": str(v["title"]),
                "instruction": str(v["instruction"]),
            }
            for k, v in sounds.items()
        },
        "confusions": {str(k).upper(): str(v) for k, v in confusions.items()},
    }
    return _tips_catalog


def get_tips_catalog() -> TipsCatalog:
    """Return loaded tips catalog, loading from disk if not yet initialized."""
    if _tips_catalog is None:
        return load_tips()
    return _tips_catalog


def get_tip(
    expected: str,
    spoken: str,
    sound_id: str | None = None,
) -> str:
    """Return a confusion-specific tip, or fallback to the sound tip or generic tip."""
    catalog = get_tips_catalog()
    confusion_key = f"{expected.strip().upper()}>{spoken.strip().upper()}"
    if confusion_key in catalog["confusions"]:
        return catalog["confusions"][confusion_key]

    resolved_sound = sound_id or PHONEME_TO_SOUND.get(expected.strip().upper())
    if resolved_sound and resolved_sound in catalog["sounds"]:
        return catalog["sounds"][resolved_sound]["instruction"]

    return GENERIC_TIP
