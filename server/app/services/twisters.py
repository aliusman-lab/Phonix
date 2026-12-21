"""Tongue-twister catalog helpers and lenient per-word scoring."""

import json
from pathlib import Path
from typing import TypedDict


class TwisterWordResult(TypedDict):
    word: str
    status: str
    wrong_sounds: list[str]


def classify_word(
    expected_phonemes: list[str],
    spoken_phonemes: list[str],
    *,
    threshold: float = 0.55,
) -> tuple[str, list[str]]:
    """Classify a synthetic/aligned word using lenient sequence overlap."""
    if not spoken_phonemes:
        return "missing", expected_phonemes
    expected_set = set(expected_phonemes)
    overlap = len(expected_set.intersection(spoken_phonemes))
    ratio = overlap / max(1, len(expected_set))
    if ratio >= threshold:
        return "clear", []
    wrong = [p for p in expected_phonemes if p not in spoken_phonemes]
    return "unclear", wrong


DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "twisters.json"


def load_twisters() -> list[dict[str, object]]:
    with DATA_PATH.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, list):
        raise ValueError("twisters.json must contain a list")
    return data


def get_twister(twister_id: str) -> dict[str, object] | None:
    return next(
        (item for item in load_twisters() if item.get("id") == twister_id),
        None,
    )
