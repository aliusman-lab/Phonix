"""Custom exception type for structured Phonix API errors."""


class ApiError(Exception):
    """Structured HTTP error converted to ErrorResponse by global handlers."""

    def __init__(self, status_code: int, code: str, message: str) -> None:
        self.status_code = status_code
        self.code = code
        self.message = message
        super().__init__(message)
