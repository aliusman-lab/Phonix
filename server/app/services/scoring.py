"""Pure weighted phoneme alignment and scoring functions."""

from dataclasses import dataclass

from app.models.schemas import Mistake
from app.services.phonemes import arpabet_to_ipa
from app.services.tips import get_tip


@dataclass
class AlignmentOperation:
    type: str
    expected: str
    spoken: str
    cost: float


VOWELS = set("AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW".split())
VOICED_VOICELESS = {
    frozenset(("P", "B")), frozenset(("T", "D")), frozenset(("K", "G")),
    frozenset(("F", "V")), frozenset(("TH", "DH")),
    frozenset(("S", "Z")), frozenset(("SH", "ZH")),
}
SAME_PLACE = {
    frozenset(("TH", "T")), frozenset(("TH", "S")), frozenset(("TH", "F")),
    frozenset(("DH", "D")), frozenset(("V", "W")), frozenset(("SH", "S")),
    frozenset(("CH", "SH")), frozenset(("R", "L")),
}


def _r_tolerant(expected: str, spoken: str) -> bool:
    return expected in {"R", "ER"} and spoken in {"R", "ER", "W", "AH"}


def _vowel_tolerant(expected: str, spoken: str) -> bool:
    # Schwa/reduced vowels and small vowel-quality shifts are not harshly penalised.
    if expected in VOWELS and spoken in VOWELS:
        return abs(VOWELS_ORDER.get(expected, 0) - VOWELS_ORDER.get(spoken, 0)) <= 2
    return False


VOWELS_ORDER = {
    "IY": 1, "IH": 2, "EY": 3, "EH": 4, "AE": 5, "AA": 6,
    "AH": 7, "ER": 8, "UH": 9, "UW": 10, "AO": 11, "OW": 12,
    "AW": 13, "AY": 14, "OY": 15,
}


def substitution_cost(expected: str, spoken: str) -> float:
    """Return a conservative phonetic substitution cost."""
    expected = expected.upper()
    spoken = spoken.upper()
    if expected == spoken:
        return 0.0
    if frozenset((expected, spoken)) in VOICED_VOICELESS:
        return 0.38
    if frozenset((expected, spoken)) in SAME_PLACE:
        return 0.42
    if _r_tolerant(expected, spoken):
        return 0.28
    if _vowel_tolerant(expected, spoken):
        return 0.34
    if expected in VOWELS and spoken in VOWELS:
        return 0.55
    if expected in VOWELS or spoken in VOWELS:
        return 0.75
    return 1.0


def align_weighted(
    expected: list[str],
    spoken: list[str],
    target_phonemes: list[str] | None = None,
) -> list[AlignmentOperation]:
    """Weighted Needleman-Wunsch alignment."""
    if isinstance(target_phonemes, str):
        target_set = {target_phonemes.upper()}
    else:
        target_set = {p.upper() for p in (target_phonemes or [])}
    n, m = len(expected), len(spoken)
    dp = [[0.0] * (m + 1) for _ in range(n + 1)]
    back = [[""] * (m + 1) for _ in range(n + 1)]
    for i in range(1, n + 1):
        weight = 2.0 if expected[i - 1].upper() in target_set else 1.0
        dp[i][0] = dp[i - 1][0] + weight
        back[i][0] = "delete"
    for j in range(1, m + 1):
        dp[0][j] = dp[0][j - 1] + 1.0
        back[0][j] = "insert"

    for i in range(1, n + 1):
        for j in range(1, m + 1):
            e, s = expected[i - 1].upper(), spoken[j - 1].upper()
            weight = 2.0 if e in target_set else 1.0
            sub = dp[i - 1][j - 1] + substitution_cost(e, s) * weight
            delete = dp[i - 1][j] + weight
            insert = dp[i][j - 1] + 1.0
            best = min(sub, delete, insert)
            dp[i][j] = best
            if best == sub:
                back[i][j] = "match" if s == e else "substitution"
            elif best == delete:
                back[i][j] = "delete"
            else:
                back[i][j] = "insert"

    operations: list[AlignmentOperation] = []
    i, j = n, m
    while i or j:
        action = back[i][j]
        if action in {"match", "substitution"}:
            e, s = expected[i - 1].upper(), spoken[j - 1].upper()
            operations.append(AlignmentOperation(
                action, e, s,
                0.0 if action == "match" else substitution_cost(e, s),
            ))
            i -= 1
            j -= 1
        elif action == "delete":
            operations.append(AlignmentOperation(
                "deletion", expected[i - 1].upper(), "", 1.0,
            ))
            i -= 1
        else:
            operations.append(AlignmentOperation(
                "insertion", "", spoken[j - 1].upper(), 1.0,
            ))
            j -= 1
    operations.reverse()
    return operations


def _target_accuracy(
    operations: list[AlignmentOperation],
    target_phonemes: list[str],
) -> tuple[float, bool]:
    if isinstance(target_phonemes, str):
        targets = {target_phonemes.upper()}
    else:
        targets = {p.upper() for p in target_phonemes}
    if not targets:
        return 100.0, False
    target_ops = [op for op in operations if op.expected.upper() in targets]
    if not target_ops:
        return 100.0, False
    matched = sum(
        1.0 if op.type == "match" else max(0.0, 1.0 - op.cost)
        for op in target_ops
    )
    has_mistake = any(op.type != "match" for op in target_ops)
    return 100.0 * matched / len(target_ops), has_mistake


def _whole_similarity(
    operations: list[AlignmentOperation],
    expected: list[str],
) -> float:
    if not expected:
        return 100.0
    weighted_total = sum(
        2.0 if op.expected.upper() in {p.upper() for p in expected} else 1.0
        for op in operations
    )
    earned = sum(
        (2.0 if op.expected.upper() in {p.upper() for p in expected} else 1.0)
        * (1.0 - op.cost)
        if op.type != "match" else
        (2.0 if op.expected.upper() in {p.upper() for p in expected} else 1.0)
        for op in operations
    )
    return max(0.0, 100.0 * earned / max(weighted_total, 1.0))


def score_pronunciation(
    expected: list[str],
    spoken: list[str],
    transcript: str,
    target_phonemes: list[str],
    word: str,
    correct_threshold: int = 85,
    close_threshold: int = 60,
    target_weight: float = 0.50,
    whole_word_weight: float = 0.35,
    transcript_weight: float = 0.15,
) -> tuple[int, str, list[Mistake], list[AlignmentOperation]]:
    """Score with phoneme evidence dominant and transcript as a gentle nudge."""
    operations = align_weighted(expected, spoken, target_phonemes)
    target_accuracy, target_mistake = _target_accuracy(operations, target_phonemes)

    # Count exact aligned matches as similarity 1.0 and substitutions by cost.
    whole_similarity = _whole_similarity(operations, expected)
    if not transcript.strip():
        transcript_match = 0.0
    elif transcript.strip().lower() == word.strip().lower():
        transcript_match = 100.0
    elif word.strip().lower() in transcript.strip().lower():
        transcript_match = 85.0
    else:
        transcript_match = 25.0

    score = round(
        target_accuracy * target_weight
        + whole_similarity * whole_word_weight
        + transcript_match * transcript_weight
    )
    score = max(0, min(100, int(score)))

    # Hard rule: if a target sound is replaced or deleted, it cannot be "correct".
    if target_mistake and score >= correct_threshold:
        score = correct_threshold - 1

    if score >= correct_threshold:
        label = "correct"
    elif score >= close_threshold:
        label = "close"
    else:
        label = "try_again"

    if isinstance(target_phonemes, str):
        target_set = {target_phonemes.upper()}
    else:
        target_set = {p.upper() for p in target_phonemes}
    candidates = [
        op for op in operations
        if op.type != "match" and op.expected
    ]
    candidates.sort(
        key=lambda op: (
            op.expected.upper() not in target_set,
            op.cost,
        )
    )
    mistakes: list[Mistake] = []
    for op in candidates[:3]:
        if op.type == "deletion":
            mistake_type = "deletion"
            spoken = ""
        elif op.type == "insertion":
            mistake_type = "insertion"
            spoken = op.spoken
        else:
            mistake_type = "substitution"
            spoken = op.spoken
        mistakes.append(Mistake(
            expected=op.expected,
            spoken=spoken,
            type=mistake_type,
            tip=get_tip(op.expected, spoken),
        ))
    return score, label, mistakes, operations
