"""Build curated server/app/data/words.json from the CMU Pronouncing Dictionary."""

from collections import Counter
import json
from pathlib import Path
import re
import sys

from nltk.corpus import cmudict

SERVER_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_PATH = SERVER_ROOT / "app" / "data" / "words.json"

ALLOWED_SOUNDS = ("th", "r", "s", "sh", "ch", "v", "w", "k", "g")
ALLOWED_LEVELS = ("easy", "medium", "hard")

TARGET_PHONEMES_BY_SOUND: dict[str, set[str]] = {
    "th": {"TH", "DH"},
    "r": {"R", "ER"},
    "s": {"S"},
    "sh": {"SH"},
    "ch": {"CH"},
    "v": {"V"},
    "w": {"W"},
    "k": {"K"},
    "g": {"G"},
}

COMMON_MISTAKE_BY_SOUND: dict[str, str] = {
    "th": "T, D, or S instead of TH",
    "r": "W or L instead of R",
    "s": "TH or SH instead of S",
    "sh": "S instead of SH",
    "ch": "SH or T instead of CH",
    "v": "W instead of V",
    "w": "V instead of W",
    "k": "G or T instead of K",
    "g": "K or D instead of G",
}

# Curated everyday English words grouped by target sound and difficulty level.
CURATED_WORDS: dict[str, list[tuple[str, str]]] = {
    "th": [
        ("think", "easy"),
        ("three", "easy"),
        ("thank", "easy"),
        ("this", "easy"),
        ("that", "easy"),
        ("mouth", "easy"),
        ("bath", "easy"),
        ("tooth", "medium"),
        ("mother", "medium"),
        ("brother", "medium"),
        ("weather", "medium"),
        ("birthday", "medium"),
        ("healthy", "hard"),
        ("strength", "hard"),
        ("thrill", "hard"),
    ],
    "r": [
        ("red", "easy"),
        ("rain", "easy"),
        ("run", "easy"),
        ("rice", "easy"),
        ("read", "easy"),
        ("green", "medium"),
        ("bread", "medium"),
        ("river", "medium"),
        ("carrot", "medium"),
        ("sorry", "medium"),
        ("parrot", "hard"),
        ("library", "hard"),
        ("umbrella", "hard"),
        ("squirrel", "hard"),
    ],
    "s": [
        ("sun", "easy"),
        ("sit", "easy"),
        ("bus", "easy"),
        ("sock", "easy"),
        ("soup", "easy"),
        ("smile", "medium"),
        ("sister", "medium"),
        ("school", "medium"),
        ("pencil", "medium"),
        ("listen", "medium"),
        ("bicycle", "hard"),
        ("science", "hard"),
        ("hospital", "hard"),
        ("astronaut", "hard"),
    ],
    "sh": [
        ("shoe", "easy"),
        ("ship", "easy"),
        ("shop", "easy"),
        ("fish", "easy"),
        ("wash", "easy"),
        ("brush", "medium"),
        ("shine", "medium"),
        ("shadow", "medium"),
        ("ocean", "medium"),
        ("station", "medium"),
        ("mushroom", "hard"),
        ("sunshine", "hard"),
        ("flashlight", "hard"),
        ("dictionary", "hard"),
    ],
    "ch": [
        ("chair", "easy"),
        ("cheese", "easy"),
        ("child", "easy"),
        ("lunch", "easy"),
        ("watch", "easy"),
        ("beach", "medium"),
        ("march", "medium"),
        ("teacher", "medium"),
        ("chicken", "medium"),
        ("kitchen", "medium"),
        ("chocolate", "hard"),
        ("picture", "hard"),
        ("adventure", "hard"),
        ("challenge", "hard"),
    ],
    "v": [
        ("van", "easy"),
        ("very", "easy"),
        ("love", "easy"),
        ("five", "easy"),
        ("wave", "easy"),
        ("voice", "medium"),
        ("visit", "medium"),
        ("seven", "medium"),
        ("glove", "medium"),
        ("heavy", "medium"),
        ("evening", "hard"),
        ("travel", "hard"),
        ("favorite", "hard"),
        ("vegetable", "hard"),
    ],
    "w": [
        ("water", "easy"),
        ("walk", "easy"),
        ("warm", "easy"),
        ("wind", "easy"),
        ("wood", "easy"),
        ("away", "easy"),
        ("window", "medium"),
        ("winter", "medium"),
        ("welcome", "medium"),
        ("sweater", "medium"),
        ("sweet", "medium"),
        ("swim", "medium"),
        ("whisper", "hard"),
        ("wonderful", "hard"),
        ("sandwich", "hard"),
    ],
    "k": [
        ("cat", "easy"),
        ("key", "easy"),
        ("cup", "easy"),
        ("book", "easy"),
        ("cake", "easy"),
        ("milk", "medium"),
        ("kite", "medium"),
        ("clock", "medium"),
        ("music", "medium"),
        ("monkey", "medium"),
        ("jacket", "hard"),
        ("doctor", "hard"),
        ("backpack", "hard"),
        ("breakfast", "hard"),
    ],
    "g": [
        ("go", "easy"),
        ("girl", "easy"),
        ("game", "easy"),
        ("bag", "easy"),
        ("dog", "easy"),
        ("egg", "easy"),
        ("gold", "medium"),
        ("grape", "medium"),
        ("tiger", "medium"),
        ("garden", "medium"),
        ("finger", "hard"),
        ("dragon", "hard"),
        ("hungry", "hard"),
        ("guitar", "hard"),
    ],
}


def strip_stress(phoneme: str) -> str:
    """Remove trailing ARPAbet lexical stress digits (e.g. IH1 -> IH)."""
    return re.sub(r"\d+$", "", phoneme).upper()


def build_words() -> int:
    """Generate words.json from CMUdict and print summary counts."""
    cmu = cmudict.dict()
    entries: list[dict[str, object]] = []
    skipped: list[tuple[str, str]] = []
    word_counts: Counter[str] = Counter()
    seen_ids: set[str] = set()

    for sound, items in CURATED_WORDS.items():
        if sound not in ALLOWED_SOUNDS:
            raise ValueError(f"Unsupported sound group: {sound}")

        target_set = TARGET_PHONEMES_BY_SOUND[sound]
        for word_text, level in items:
            if level not in ALLOWED_LEVELS:
                raise ValueError(f"Unsupported level '{level}' for '{word_text}'")

            key = word_text.lower().strip()
            pronunciations = cmu.get(key)
            if not pronunciations:
                skipped.append((word_text, "not found in CMUdict"))
                continue

            phonemes = [strip_stress(p) for p in pronunciations[0]]
            if any(re.search(r"\d", p) for p in phonemes):
                raise ValueError(f"Stress digit left in phonemes for '{word_text}': {phonemes}")

            target_phonemes = [p for p in phonemes if p in target_set]
            if not target_phonemes:
                skipped.append(
                    (word_text, f"no target phoneme in {sorted(target_set)} (got {phonemes})")
                )
                continue

            word_counts[key] += 1
            word_id = f"{key}_{word_counts[key]:02d}"
            if word_id in seen_ids:
                raise ValueError(f"Duplicate generated word id: {word_id}")
            seen_ids.add(word_id)

            entries.append(
                {
                    "id": word_id,
                    "word": key,
                    "sound": sound,
                    "level": level,
                    "phonemes": phonemes,
                    "commonMistake": COMMON_MISTAKE_BY_SOUND[sound],
                    "targetPhonemes": target_phonemes,
                }
            )

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT_PATH.write_text(json.dumps(entries, indent=2) + "\n", encoding="utf-8")

    sound_counts = Counter(str(item["sound"]) for item in entries)
    level_counts = Counter(str(item["level"]) for item in entries)

    print(f"Wrote {len(entries)} words to {OUTPUT_PATH}")
    print("\nCount per sound:")
    for sound in ALLOWED_SOUNDS:
        print(f"  {sound:<4}: {sound_counts[sound]}")

    print("\nCount per level:")
    for level in ALLOWED_LEVELS:
        print(f"  {level:<7}: {level_counts[level]}")

    if skipped:
        print("\nSkipped words:")
        for word_text, reason in skipped:
            print(f"  - {word_text}: {reason}")
        return 1

    print("\nSkipped words: none")
    return 0


if __name__ == "__main__":
    sys.exit(build_words())
