"""Inspect raw wav2vec2 output and the real alignment for one recording."""

import argparse
import time
from pathlib import Path

from app.services.audio import convert_upload
from app.services.phonemes import (
    arpabet_to_ipa,
    recognise_phonemes,
    recognise_raw_text,
)
from app.services.scoring import align_weighted, score_pronunciation
from app.services.transcribe import transcribe
from app.services.words import get_word_by_id


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("audio_file")
    parser.add_argument("word_id")
    args = parser.parse_args()

    path = Path(args.audio_file)
    if not path.exists():
        raise SystemExit(f"Audio file not found: {path}")
    word = get_word_by_id(args.word_id)
    if word is None:
        raise SystemExit(f"Unknown word_id: {args.word_id}")

    converted = convert_upload(path)
    whisper_start = time.perf_counter()
    transcript = transcribe(converted.samples)
    whisper_ms = int((time.perf_counter() - whisper_start) * 1000)
    phoneme_start = time.perf_counter()
    raw_tokens = recognise_raw_text(converted.samples)
    spoken = recognise_phonemes(converted.samples)
    phoneme_ms = int((time.perf_counter() - phoneme_start) * 1000)
    score, label, mistakes, operations = score_pronunciation(
        list(word.phonemes), spoken, transcript.text,
        list(word.targetPhonemes), word.word,
    )

    print(f"RAW model tokens: {raw_tokens}")
    print(f"RAW normalised spoken ARPAbet: {' '.join(spoken)}")
    print(f"Transcript: {transcript.text}")
    print(f"Expected ARPAbet: {' '.join(word.phonemes)}")
    print(f"Spoken IPA: {' '.join(arpabet_to_ipa(spoken))}")
    print(f"Expected IPA: {' '.join(arpabet_to_ipa(list(word.phonemes)))}")
    print("Alignment:")
    for op in operations:
        print(f"  {op.type}: {op.expected or '-'} -> {op.spoken or '-'}")
    print(f"Score: {score}")
    print(f"Label: {label}")
    print(f"Whisper ms: {whisper_ms}")
    print(f"Phoneme ms: {phoneme_ms}")
    print(f"Mistakes: {mistakes}")


if __name__ == "__main__":
    main()
