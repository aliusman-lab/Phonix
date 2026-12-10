"""Helper for loading the ARPAbet-to-IPA phoneme map."""

import json
from pathlib import Path

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
PHONEME_MAP_PATH = DATA_DIR / "phoneme_map.json"


def load_phoneme_map(path: Path = PHONEME_MAP_PATH) -> dict[str, str]:
    """Load the ARPAbet-to-IPA symbol dictionary, skipping metadata keys."""
    if not path.exists():
        raise FileNotFoundError(f"Phoneme map file not found: {path}")

    raw_data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw_data, dict):
        raise ValueError(f"Expected JSON object in {path}")

    return {
        str(symbol): str(ipa)
        for symbol, ipa in raw_data.items()
        if not str(symbol).startswith("_")
    }
