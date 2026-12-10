"""Tests for POST /score mock endpoint."""

from fastapi.testclient import TestClient
import pytest
from app.config import Settings
from app.main import app

FAKE_WAV_BYTES = b"RIFF\x24\x00\x00\x00WAVEfmt "


def test_score_valid_odd_and_even_words() -> None:
    """POST /score returns deterministic close/correct mock responses."""
    with TestClient(app) as client:
        # 'think' has odd length -> 1 deterministic mock substitution ("close")
        odd_resp = client.post(
            "/score",
            data={"word_id": "think_01"},
            files={"audio": ("sample.wav", FAKE_WAV_BYTES, "audio/wav")},
        )
        assert odd_resp.status_code == 200
        odd_data = odd_resp.json()
        assert odd_data["word"] == "think"
        assert odd_data["transcript"] == "think"
        assert odd_data["mock"] is True
        assert odd_data["label"] == "close"
        assert 0 <= odd_data["score"] <= 100
        assert len(odd_data["mistakes"]) == 1
        assert odd_data["mistakes"][0]["expected"] == "TH"
        assert odd_data["mistakes"][0]["type"] == "substitution"
        assert odd_data["mistakes"][0]["tip"]

        # 'this' has even length -> no mistakes ("correct")
        even_resp = client.post(
            "/score",
            data={"word_id": "this_01"},
            files={"audio": ("sample.m4a", FAKE_WAV_BYTES, "audio/m4a")},
        )
        assert even_resp.status_code == 200
        even_data = even_resp.json()
        assert even_data["word"] == "this"
        assert even_data["mock"] is True
        assert even_data["label"] == "correct"
        assert even_data["mistakes"] == []


def test_score_unknown_word_returns_404() -> None:
    """POST /score returns 404 with standard error JSON for unknown word_id."""
    with TestClient(app) as client:
        response = client.post(
            "/score",
            data={"word_id": "unknown_99"},
            files={"audio": ("sample.wav", FAKE_WAV_BYTES, "audio/wav")},
        )
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "word_not_found"


def test_score_empty_audio_returns_400() -> None:
    """POST /score rejects empty audio files with 400."""
    with TestClient(app) as client:
        response = client.post(
            "/score",
            data={"word_id": "think_01"},
            files={"audio": ("empty.wav", b"", "audio/wav")},
        )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "empty_audio"


def test_score_unsupported_media_type_returns_415() -> None:
    """POST /score rejects non-audio uploads with 415."""
    with TestClient(app) as client:
        response = client.post(
            "/score",
            data={"word_id": "think_01"},
            files={"audio": ("notes.txt", b"hello", "text/plain")},
        )
    assert response.status_code == 415
    assert response.json()["error"]["code"] == "unsupported_media_type"


def test_score_oversized_audio_returns_413(monkeypatch: pytest.MonkeyPatch) -> None:
    """POST /score rejects uploads larger than MAX_AUDIO_BYTES with 413."""
    small_limit_settings = Settings(MAX_AUDIO_BYTES=8)
    monkeypatch.setattr(
        "app.api.routes.score.get_settings", lambda: small_limit_settings
    )

    with TestClient(app) as client:
        response = client.post(
            "/score",
            data={"word_id": "think_01"},
            files={"audio": ("big.wav", FAKE_WAV_BYTES, "audio/wav")},
        )
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "audio_too_large"
