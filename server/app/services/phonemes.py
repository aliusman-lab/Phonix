"""Wav2Vec2 phoneme recognition and ARPAbet/IPA normalisation."""

import json
from pathlib import Path
import re
import numpy as np
import torch

from app.core.model_loader import get_models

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


def _strip_marks(token: str) -> str:
    """Remove stress and length marks while retaining base phoneme identity."""
    # Model evidence is captured in debug_phonemes.py; these are conservative rules.
    return token.replace("ˈ", "").replace("ˌ", "").replace("ː", "").replace("ˑ", "")


_IPA_TO_ARPA = {
    "θ": "TH", "ð": "DH", "ɹ": "R", "ɚ": "ER", "ɝ": "ER",
    "s": "S", "ʃ": "SH", "tʃ": "CH", "dʒ": "JH",
    "v": "V", "w": "W", "b": "B", "d": "D", "f": "F",
    "g": "G", "h": "HH", "k": "K", "l": "L", "l̩": "L",
    "m": "M", "n": "N", "ŋ": "NG", "p": "P", "t": "T",
    "z": "Z", "ʒ": "ZH", "j": "Y", "r": "R",
    "ɑ": "AA", "a": "AA", "æ": "AE", "ʌ": "AH", "ɔ": "AO",
    "aʊ": "AW", "aɪ": "AY", "ɛ": "EH", "e": "EY",
    "ɝ": "ER", "ə": "AH", "əː": "ER", "ɪ": "IH", "i": "IY",
    "oʊ": "OW", "ɔɪ": "OY", "ʊ": "UH", "u": "UW", "eɪ": "EY",
}


def recognise_raw_text(samples: np.ndarray) -> str:
    """Return the model processor's raw greedy CTC decode string."""
    loaded = get_models()
    inputs = loaded.phoneme_processor(
        samples, sampling_rate=16000, return_tensors="pt", padding=True,
    )
    with torch.no_grad():
        logits = loaded.phoneme_model(inputs.input_values).logits
    predicted_ids = torch.argmax(logits, dim=-1)
    return str(loaded.phoneme_processor.batch_decode(predicted_ids)[0])


def recognise_phonemes(samples: np.ndarray) -> list[str]:
    """Greedy-decode wav2vec2 CTC logits and normalise the output to ARPAbet."""
    loaded = get_models()
    inputs = loaded.phoneme_processor(
        samples,
        sampling_rate=16000,
        return_tensors="pt",
        padding=True,
    )
    with torch.no_grad():
        logits = loaded.phoneme_model(inputs.input_values).logits
    predicted_ids = torch.argmax(logits, dim=-1)
    raw_text = loaded.phoneme_processor.batch_decode(predicted_ids)[0]
    raw_tokens = raw_text.split()

    # Unusual model vocabulary is not assumed; unknown tokens remain visible in
    # debug output and are conservatively converted to a best-effort inventory.
    result: list[str] = []
    for raw in raw_tokens:
        token = _strip_marks(raw.strip())
        if not token:
            continue
        if token in _IPA_TO_ARPA:
            arpa = _IPA_TO_ARPA[token]
        elif token.upper() in load_phoneme_map():
            arpa = token.upper()
        elif token.startswith("t") and token.endswith("ʃ"):
            arpa = "CH"
        elif token.startswith("d") and token.endswith("ʒ"):
            arpa = "JH"
        elif token == "ɚ":
            arpa = "ER"
        elif token == "ɝ":
            arpa = "ER"
        else:
            arpa = token.upper()
        if arpa not in result or arpa != result[-1]:
            result.append(arpa)
    return result


def arpabet_to_ipa(symbols: list[str]) -> list[str]:
    """Convert ARPAbet symbols to IPA using the verified project mapping."""
    phoneme_map = load_phoneme_map()
    return [phoneme_map.get(symbol.upper(), symbol) for symbol in symbols]
