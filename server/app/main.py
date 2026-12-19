"""FastAPI application entry point for the Phonix backend."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging
import socket
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from app.api.routes import health, score, words
from app.config import get_settings
from app.core.model_loader import load_models
from app.errors import ApiError
from app.models.schemas import ErrorDetail, ErrorResponse
from app.services.audio import verify_ffmpeg
from app.services.phonemes import load_phoneme_map
from app.services.tips import load_tips
from app.services.words import load_words

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("phonix.api")


def _get_lan_urls(port: int = 8000) -> list[str]:
    """Return phone-reachable LAN URLs for this machine."""
    ips: set[str] = set()
    try:
        hostname = socket.gethostname()
        for info in socket.getaddrinfo(hostname, None, socket.AF_INET):
            ip = str(info[4][0])
            if not ip.startswith("127.") and not ip.startswith("169.254."):
                ips.add(ip)
    except OSError:
        pass
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("8.8.8.8", 80))
            ip = str(s.getsockname()[0])
            if not ip.startswith("127."):
                ips.add(ip)
    except OSError:
        pass
    return [f"http://{ip}:{port}" for ip in sorted(ips)]


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncIterator[None]:
    """Load word, tip, and phoneme map catalogs into memory at startup."""
    try:
        loaded_words = load_words()
        load_tips()
        loaded_map = load_phoneme_map()
        verify_ffmpeg()
        if get_settings().SCORING_MODE == "real":
            load_models()
            logger.info("Startup complete: real AI models are loaded and warm.")
        else:
            logger.warning("SCORING_MODE=mock: emergency mock scoring enabled.")
        if get_settings().SAVE_DEBUG_AUDIO:
            logger.warning(
                "AUDIO PRIVACY WARNING: SAVE_DEBUG_AUDIO=true. "
                "Original uploads will be stored in server/debug_uploads/."
            )
        logger.info(
            "Startup complete: %d words and %d phonemes loaded.",
            len(loaded_words),
            len(loaded_map),
        )
        for url in _get_lan_urls():
            logger.info("Phone URL: %s (Docs: %s/docs)", url, url)
    except Exception as exc:
        logger.error("Failed to load required startup data: %s", exc)
        raise RuntimeError(f"Phonix API failed to start: {exc}") from exc

    yield


app = FastAPI(
    title="Phonix API",
    version="0.2.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _error_response(status_code: int, code: str, message: str) -> JSONResponse:
    """Serialize a structured ErrorResponse payload."""
    payload = ErrorResponse(error=ErrorDetail(code=code, message=message))
    return JSONResponse(status_code=status_code, content=payload.model_dump())


@app.exception_handler(ApiError)
async def handle_api_error(_: Request, exc: ApiError) -> JSONResponse:
    """Return consistent JSON errors for known API errors."""
    return _error_response(exc.status_code, exc.code, exc.message)


@app.exception_handler(HTTPException)
async def handle_http_exception(_: Request, exc: HTTPException) -> JSONResponse:
    """Convert FastAPI HTTPException into the standard ErrorResponse shape."""
    return _error_response(exc.status_code, f"http_{exc.status_code}", str(exc.detail))


@app.exception_handler(RequestValidationError)
async def handle_validation_error(
    _: Request, exc: RequestValidationError
) -> JSONResponse:
    """Convert request validation failures into the standard ErrorResponse shape."""
    first_error = exc.errors()[0] if exc.errors() else None
    detail_msg = (
        str(first_error.get("msg", "Invalid request parameters."))
        if first_error
        else "Invalid request parameters."
    )
    return _error_response(422, "validation_error", detail_msg)


@app.exception_handler(Exception)
async def handle_unexpected_error(_: Request, exc: Exception) -> JSONResponse:
    """Catch unhandled errors so clients always receive consistent JSON."""
    logger.exception("Unhandled exception: %s", exc)
    return _error_response(
        500,
        "internal_server_error",
        "An unexpected error occurred on the server.",
    )


app.include_router(health.router)
app.include_router(words.router)
app.include_router(score.router)
