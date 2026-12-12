"""Optional model-dependent smoke test."""

import os
import pytest


@pytest.mark.slow
@pytest.mark.skipif(os.getenv("RUN_SLOW") != "1", reason="set RUN_SLOW=1")
def test_real_models_load_and_warm() -> None:
    from app.core.model_loader import load_models, models_ready

    assert load_models() is not None
    assert models_ready()
