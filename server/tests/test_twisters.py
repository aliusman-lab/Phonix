"""Synthetic tests for lenient tongue-twister per-word classification."""

from app.services.twisters import classify_word


def test_clear_word_with_overlapping_phonemes() -> None:
    status, wrong = classify_word(["TH", "R", "IY"], ["TH", "R", "IY"])
    assert status == "clear"
    assert wrong == []


def test_unclear_word_reports_missing_expected_phonemes() -> None:
    status, wrong = classify_word(["TH", "R", "IY"], ["T", "R"])
    assert status == "unclear"
    assert wrong == ["TH", "IY"]


def test_empty_spoken_word_is_missing() -> None:
    status, wrong = classify_word(["S", "AH"], [])
    assert status == "missing"
    assert wrong == ["S", "AH"]
