"""Pure-unit tests for weighted phoneme alignment."""

import pytest

from app.services.scoring import align_weighted, score_pronunciation


def test_perfect_match_is_correct() -> None:
    score, label, mistakes, _ = score_pronunciation(
        ["TH", "IH", "NG"], ["TH", "IH", "NG"],
        "think", ["TH"], "think",
    )
    assert score == 100
    assert label == "correct"
    assert mistakes == []


def test_th_to_t_is_never_correct() -> None:
    score, label, mistakes, operations = score_pronunciation(
        ["TH", "IH", "NG"], ["T", "IH", "NG"],
        "tink", ["TH"], "think",
    )
    assert label != "correct"
    assert any(op.expected == "TH" and op.spoken == "T"
               for op in operations)
    assert mistakes[0].expected == "TH"
    assert mistakes[0].spoken == "T"
    assert mistakes[0].type == "substitution"


def test_deletion_and_insertion_operations() -> None:
    deleted = align_weighted(["TH", "IH"], ["IH"], ["TH"])
    inserted = align_weighted(["TH", "IH"], ["TH", "W", "IH"], ["TH"])
    assert any(op.type == "deletion" for op in deleted)
    assert any(op.type == "insertion" for op in inserted)


def test_lenient_vowel_variation() -> None:
    score, label, mistakes, _ = score_pronunciation(
        ["V", "EH", "R", "IY"], ["V", "IH", "R", "IY"],
        "very", ["R"], "very",
    )
    assert score >= 85 or label in {"correct", "close"}
    assert mistakes == [] or all(m.expected != "R" for m in mistakes)


def test_target_sound_mistake_caps_correct_score() -> None:
    score, label, _, _ = score_pronunciation(
        ["TH", "IH", "NG"], ["T", "IH", "NG"],
        "think", ["TH"], "think", correct_threshold=85,
    )
    assert score < 85
    assert label != "correct"
