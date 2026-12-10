"""In-memory word catalog loader and query helpers."""

import json
from pathlib import Path
from app.models.schemas import SoundId, Word, WordLevel

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
WORDS_PATH = DATA_DIR / "words.json"

_words_list: list[Word] = []
_words_by_id: dict[str, Word] = {}


def load_words(path: Path = WORDS_PATH) -> list[Word]:
    """Load and validate words.json into memory."""
    global _words_list, _words_by_id

    if not path.exists():
        raise FileNotFoundError(
            f"Words data file not found: {path}. Run scripts/build_words.py first."
        )

    raw = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(raw, list):
        raise ValueError(f"Expected a JSON list in {path}")

    loaded = [Word.model_validate(item) for item in raw]
    by_id: dict[str, Word] = {}
    for word in loaded:
        if word.id in by_id:
            raise ValueError(f"Duplicate word id '{word.id}' in {path}")
        by_id[word.id] = word

    _words_list = loaded
    _words_by_id = by_id
    return _words_list


def get_all_words() -> list[Word]:
    """Return all loaded words, loading from disk if not yet initialized."""
    if not _words_list:
        load_words()
    return _words_list


def filter_words(
    sound: SoundId | None = None,
    level: WordLevel | None = None,
) -> list[Word]:
    """Filter words by optional sound group and difficulty level."""
    words = get_all_words()
    return [
        w
        for w in words
        if (sound is None or w.sound == sound)
        and (level is None or w.level == level)
    ]


def get_word_by_id(word_id: str) -> Word | None:
    """Return a single Word by ID, or None if not found."""
    if not _words_by_id:
        load_words()
    return _words_by_id.get(word_id)
