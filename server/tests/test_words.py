"""Tests for /words endpoints and generated word/tip/phoneme catalogs."""

import json
from pathlib import Path
import re
from fastapi.testclient import TestClient
from app.main import app
from app.services.phonemes import load_phoneme_map
from app.services.tips import GENERIC_TIP, get_tip

ALLOWED_SOUNDS = {"th", "r", "s", "sh", "ch", "v", "w", "k", "g"}
WORDS_JSON = Path(__file__).resolve().parent.parent / "app" / "data" / "words.json"


def test_words_list_and_filters() -> None:
    """GET /words returns full catalog and supports sound and level filtering."""
    with TestClient(app) as client:
        all_resp = client.get("/words")
        assert all_resp.status_code == 200
        all_data = all_resp.json()
        assert isinstance(all_data["words"], list)
        assert all_data["total"] == len(all_data["words"])
        assert 100 <= all_data["total"] <= 150

        filtered_resp = client.get("/words", params={"sound": "th", "level": "easy"})
        assert filtered_resp.status_code == 200
        filtered = filtered_resp.json()
        assert filtered["total"] > 0
        assert filtered["total"] == len(filtered["words"])
        assert all(w["sound"] == "th" and w["level"] == "easy" for w in filtered["words"])


def test_word_by_id_and_404_error_shape() -> None:
    """GET /words/{word_id} returns a word or structured 404 ErrorResponse."""
    with TestClient(app) as client:
        ok_resp = client.get("/words/think_01")
        assert ok_resp.status_code == 200
        assert ok_resp.json()["word"] == "think"

        missing_resp = client.get("/words/does_not_exist_99")
        assert missing_resp.status_code == 404
        body = missing_resp.json()
        assert body["error"]["code"] == "word_not_found"
        assert "does_not_exist_99" in body["error"]["message"]


def test_words_json_sanity() -> None:
    """Verify words.json has unique IDs, valid sounds, no digits, and 100-150 items."""
    raw = json.loads(WORDS_JSON.read_text(encoding="utf-8"))
    assert isinstance(raw, list)
    assert 100 <= len(raw) <= 150

    ids = [item["id"] for item in raw]
    assert len(ids) == len(set(ids))

    for item in raw:
        assert item["sound"] in ALLOWED_SOUNDS
        assert item["level"] in {"easy", "medium", "hard"}
        assert len(item["phonemes"]) > 0
        assert len(item["targetPhonemes"]) > 0
        for phoneme in item["phonemes"]:
            assert not re.search(r"\d", phoneme)


def test_phoneme_map_and_tips_helpers() -> None:
    """Verify 39 ARPAbet mappings and confusion/sound/generic tip fallback."""
    phoneme_map = load_phoneme_map()
    assert len(phoneme_map) == 39
    assert phoneme_map["TH"] == "θ"

    with TestClient(app):
        assert "tongue tip" in get_tip("TH", "T", "th").lower()
        assert "lips" in get_tip("SH", "ZZ", "sh").lower()
        assert get_tip("XX", "YY") == GENERIC_TIP
