"""Tests for GET /health."""

from fastapi.testclient import TestClient
from app.main import app


def test_health_returns_ok_and_expected_keys() -> None:
    """Health endpoint returns 200 with version, model status, and loaded word count."""
    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["version"] == "0.1.0"
    assert data["models_loaded"] is False
    assert isinstance(data["words_loaded"], int)
    assert 100 <= data["words_loaded"] <= 150
