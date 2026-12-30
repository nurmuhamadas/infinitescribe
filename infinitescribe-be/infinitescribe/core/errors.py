from typing import Any

from fastapi import FastAPI, Request, status
from fastapi.encoders import jsonable_encoder
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class ApiError(Exception):
    """HTTP error carrying a stable machine-readable error_code alongside an English detail."""

    def __init__(
        self,
        *,
        status_code: int,
        detail: str,
        error_code: str,
        error_params: dict[str, Any] | None = None,
    ) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail
        self.error_code = error_code
        self.error_params = error_params


async def _handle_api_error(_request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, ApiError):
        raise exc
    payload: dict[str, Any] = {
        "detail": exc.detail,
        "error_code": exc.error_code,
    }
    if exc.error_params is not None:
        payload["error_params"] = exc.error_params
    return JSONResponse(status_code=exc.status_code, content=payload)


async def _handle_validation_error(_request: Request, exc: Exception) -> JSONResponse:
    if not isinstance(exc, RequestValidationError):
        raise exc
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
        content={
            "detail": jsonable_encoder(exc.errors()),
            "error_code": "VALIDATION_ERROR",
        },
    )


def register_exception_handlers(application: FastAPI) -> None:
    """Register shared JSON error handlers that emit error_code alongside detail."""
    application.add_exception_handler(ApiError, _handle_api_error)
    application.add_exception_handler(RequestValidationError, _handle_validation_error)
