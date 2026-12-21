"""Add CMUdict ARPAbet phonemes to the curated tongue-twister catalog."""

import json
import re
from pathlib import Path

from nltk.corpus import cmudict


SERVER_ROOT = Path(__file__).resolve().parent.parent
SOURCE_PATH = SERVER_ROOT / "app" / "data" / "twisters.json"


def strip_stress(phoneme: str) -> str:
    return re.sub(r"\d+$", "", phoneme).upper()


def main() -> int:
    cmu = cmudict.dict()
    with SOURCE_PATH.open("r", encoding="utf-8") as handle:
        twisters = json.load(handle)

    for twister in twisters:
        phonemes: list[str] = []
        for word in re.findall(r"[A-Za-z]+(?:'[A-Za-z]+)?", str(twister["text"])):
            pronunciation = cmu.get(word.lower().strip("'"))
            if pronunciation:
                phonemes.extend(strip_stress(item) for item in pronunciation[0])
            else:
                phonemes.append("[UNK]")
        twister["expectedPhonemes"] = phonemes

    with SOURCE_PATH.open("w", encoding="utf-8") as handle:
        json.dump(twisters, handle, indent=2, ensure_ascii=True)
        handle.write("\n")
    print(f"Updated {len(twisters)} twisters")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
