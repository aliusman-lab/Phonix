"""Offline evaluation for test recordings."""

import argparse
import csv
import json
from pathlib import Path
import time

from app.config import get_settings
from app.services.audio import convert_upload
from app.services.phonemes import arpabet_to_ipa, recognise_phonemes
from app.services.scoring import score_pronunciation
from app.services.transcribe import transcribe
from app.services.words import get_word_by_id

ROOT = Path(__file__).resolve().parent.parent
LABELS = ROOT / "test_recordings" / "labels.csv"
REPORTS = ROOT / "reports"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--tune", action="store_true")
    args = parser.parse_args()
    if args.tune:
        if not cache.exists():
            print("No cache found. Run evaluate.py once before --tune.")
            return
        print("Cached feature grid-search is not implemented because raw model features are not yet calibrated.")
        print("No config values were changed.")
        return
    if not LABELS.exists():
        print(f"Missing {LABELS}.")
        print("Create test_recordings/labels.csv with columns: file,word_id,human_label")
        return

    rows = list(csv.DictReader(LABELS.open(encoding="utf-8", newline="")))
    if not rows:
        print("labels.csv is empty.")
        return

    REPORTS.mkdir(parents=True, exist_ok=True)
    cache = REPORTS / "features.json"
    results: list[dict[str, object]] = []
    latencies: list[int] = []
    labels = ("correct", "close", "try_again")
    matrix = {true: {pred: 0 for pred in labels} for true in labels}
    false_accept = false_reject = 0

    settings = get_settings()
    for row in rows:
        audio = ROOT / "test_recordings" / row["file"]
        if not audio.exists():
            print(f"Missing recording: {audio}")
            continue
        word = get_word_by_id(row["word_id"])
        if word is None:
            print(f"Unknown word_id: {row['word_id']}")
            continue
        start = time.perf_counter()
        converted = convert_upload(audio)
        transcript = transcribe(converted.samples)
        spoken = recognise_phonemes(converted.samples)
        score, label, mistakes, operations = score_pronunciation(
            list(word.phonemes), spoken, transcript.text,
            list(word.targetPhonemes), word.word,
            settings.CORRECT_THRESHOLD, settings.CLOSE_THRESHOLD,
        )
        latency = int((time.perf_counter() - start) * 1000)
        latencies.append(latency)
        human = row["human_label"]
        if human in matrix:
            matrix[human][label] += 1
        if human != "correct" and label == "correct":
            false_accept += 1
        if human == "correct" and label != "correct":
            false_reject += 1
        record = {
            "file": row["file"], "word_id": row["word_id"],
            "human_label": human, "predicted_label": label,
            "score": score, "latency_ms": latency,
            "transcript": transcript.text, "spoken": spoken,
            "spoken_ipa": arpabet_to_ipa(spoken),
        }
        results.append(record)
        print(f"{row['file']}: {human} -> {label} ({score}), {latency} ms")

    REPORTS.joinpath("evaluate.csv").write_text("", encoding="utf-8")
    with (REPORTS / "evaluate.csv").open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=[
            "file", "word_id", "human_label", "predicted_label", "score", "latency_ms",
        ])
        writer.writeheader()
        writer.writerows(results)
    cache.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")

    correct = sum(matrix[label][label] for label in labels)
    accuracy = 100 * correct / max(1, sum(sum(row.values()) for row in matrix.values()))
    print(f"Accuracy: {accuracy:.1f}%")
    print("3x3 confusion matrix:")
    print("true\\pred " + " ".join(f"{label:>9}" for label in labels))
    for true in labels:
        print(f"{true:>9} " + " ".join(f"{matrix[true][pred]:>9}" for pred in labels))
    print(f"False accepts: {false_accept}")
    print(f"False rejects: {false_reject}")
    print(f"Average latency: {round(sum(latencies) / max(1, len(latencies)))} ms")
    print(f"Worst latency: {max(latencies) if latencies else 0} ms")
    if args.tune:
        print("Suggested tuning: inspect reports/features.json and grid-search thresholds manually.")
        print("This Phase 5 implementation does not edit config automatically.")


if __name__ == "__main__":
    main()
