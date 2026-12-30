"""Translates internal backend exceptions into concise, user-facing error messages."""

import errno
import socket
from dataclasses import dataclass

import av.error

from infinitescribe.services.media import InvalidMediaError


@dataclass(frozen=True, slots=True)
class SanitizedError:
    """Stable machine-readable error code paired with an English fallback message."""

    code: str
    message: str


MODEL_DOWNLOAD_DISK_FULL_MESSAGE = (
    "Not enough disk space to download the Transcription Model. "
    "Free up storage space and try again."
)
MODEL_DOWNLOAD_PERMISSION_MESSAGE = (
    "Permission denied while saving the Transcription Model to the cache folder. "
    "Check folder permissions and try again."
)
MODEL_DOWNLOAD_OFFLINE_MESSAGE = (
    "Cannot download the Transcription Model while offline mode is enabled. "
    "Disable offline mode or install the model manually."
)
MODEL_DOWNLOAD_TIMEOUT_MESSAGE = (
    "The Transcription Model download timed out. Check your internet connection and try again."
)
MODEL_DOWNLOAD_NETWORK_MESSAGE = (
    "Could not connect to Hugging Face to download the Transcription Model. "
    "Check your internet connection and try again."
)
MODEL_DOWNLOAD_AUTH_MESSAGE = (
    "Could not access the Transcription Model on Hugging Face due to an authentication "
    "or access error. Check your Hugging Face access settings or try again later."
)
MODEL_DOWNLOAD_NOT_FOUND_MESSAGE = (
    "The Transcription Model could not be found on Hugging Face. "
    "Check for an InfiniteScribe update or install the model manually."
)
MODEL_DOWNLOAD_RATE_LIMIT_MESSAGE = (
    "Hugging Face rate-limited the Transcription Model download. Wait a moment and try again."
)
MODEL_DOWNLOAD_HF_ERROR_MESSAGE = (
    "Hugging Face returned an error while downloading the Transcription Model. "
    "Wait a moment and try again."
)
MODEL_DOWNLOAD_GENERIC_MESSAGE = (
    "Failed to download the Transcription Model due to an unexpected error. "
    "Check the server logs for details."
)

TRANSCRIPTION_DISK_FULL_MESSAGE = (
    "Not enough disk space to complete transcription. Free up storage space and try again."
)
TRANSCRIPTION_PERMISSION_MESSAGE = (
    "Permission denied while accessing the File or saving the Transcript. "
    "Check folder permissions and try again."
)
TRANSCRIPTION_CUDA_OOM_MESSAGE = (
    "GPU ran out of memory while transcribing this File. "
    "Try a smaller Transcription Model or retry."
)
TRANSCRIPTION_CUDA_RUNTIME_MESSAGE = (
    "CUDA GPU runtime libraries are missing or could not be loaded. "
    "Check Settings for GPU setup instructions or run on CPU."
)
TRANSCRIPTION_MODEL_MISSING_MESSAGE = (
    "The selected Transcription Model is not available locally. "
    "Download it in Settings and try again."
)
TRANSCRIPTION_INVALID_MEDIA_MESSAGE = (
    "Could not decode this File. It may be corrupted or in an unsupported audio or video format."
)
TRANSCRIPTION_GENERIC_MESSAGE = (
    "Transcription failed due to an unexpected error. Check the server logs for details."
)

_WINDOWS_ERROR_DISK_FULL = 112

_TIMEOUT_CLASS_NAMES = frozenset(
    {
        "TimeoutException",
        "ConnectTimeout",
        "ReadTimeout",
        "WriteTimeout",
        "PoolTimeout",
        "Timeout",
        "InferenceTimeoutError",
        "InferenceEndpointTimeoutError",
    }
)

_NETWORK_CLASS_NAMES = frozenset(
    {
        "ConnectError",
        "NetworkError",
        "ProxyError",
        "RemoteProtocolError",
        "TransportError",
        "RequestError",
        "ProtocolError",
        "SSLError",
        "NameResolutionError",
        "MaxRetryError",
    }
)

_HF_AUTH_CLASS_NAMES = frozenset(
    {
        "GatedRepoError",
        "LocalTokenNotFoundError",
    }
)

_HF_NOT_FOUND_CLASS_NAMES = frozenset(
    {
        "RepositoryNotFoundError",
        "EntryNotFoundError",
        "RemoteEntryNotFoundError",
        "RevisionNotFoundError",
        "DisabledRepoError",
    }
)

_DISK_FULL_PHRASES = (
    "no space left on device",
    "not enough space",
    "disk full",
    "enospc",
)

_PERMISSION_PHRASES = (
    "permission denied",
    "access is denied",
    "read-only file system",
)

_TIMEOUT_PHRASES = (
    "timed out",
    "read timeout",
    "connect timeout",
)

_NETWORK_PHRASES = (
    "name or service not known",
    "temporary failure in name resolution",
    "getaddrinfo failed",
    "nodename nor servname",
    "failed to establish a new connection",
    "connection reset",
    "connection refused",
    "network is unreachable",
)

_CUDA_RUNTIME_PHRASES = (
    "cublas",
    "cudnn",
    "libcuda",
    "libcudart",
    "nvcuda",
    "cuda driver",
    "cuda error",
    "cuda failed",
    "cuda runtime",
)

_MODEL_MISSING_PHRASES = (
    "local_files_only",
    "cannot find the requested files in the cached path",
    "unable to open file 'model.bin'",
)

_INVALID_MEDIA_PHRASES = (
    "invalid data found when processing input",
    "corrupted audio",
    "corrupted media",
    "unsupported audio",
    "no audio stream",
    "could not decode",
    "failed to decode",
)


def _iter_exception_chain(exc: BaseException) -> list[BaseException]:
    """Return ``exc`` followed by its explicit cause and implicit context chain."""
    chain: list[BaseException] = []
    seen: set[int] = set()
    current: BaseException | None = exc
    while current is not None and id(current) not in seen:
        seen.add(id(current))
        chain.append(current)
        current = current.__cause__ or current.__context__
    return chain


def _has_class_name(exc: BaseException, names: frozenset[str]) -> bool:
    return any(cls.__name__ in names for cls in type(exc).__mro__)


def _is_disk_full_error(exc: BaseException) -> bool:
    if isinstance(exc, OSError):
        if exc.errno == errno.ENOSPC:
            return True
        if getattr(exc, "winerror", None) == _WINDOWS_ERROR_DISK_FULL:
            return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _DISK_FULL_PHRASES)


def _is_permission_error(exc: BaseException) -> bool:
    if isinstance(exc, PermissionError):
        return True
    if isinstance(exc, OSError) and exc.errno in {errno.EACCES, errno.EPERM, errno.EROFS}:
        return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _PERMISSION_PHRASES)


def _is_offline_error(exc: BaseException) -> bool:
    if _has_class_name(exc, frozenset({"OfflineModeIsEnabled"})):
        return True
    return "offline mode" in str(exc).lower()


def _is_timeout_error(exc: BaseException) -> bool:
    if isinstance(exc, TimeoutError):
        return True
    if _has_class_name(exc, _TIMEOUT_CLASS_NAMES):
        return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _TIMEOUT_PHRASES)


def _is_network_error(exc: BaseException) -> bool:
    if isinstance(exc, (ConnectionError, socket.gaierror)):
        return True
    if _has_class_name(exc, _NETWORK_CLASS_NAMES):
        return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _NETWORK_PHRASES)


def _classify_hf_error(exc: BaseException) -> SanitizedError | None:
    if _has_class_name(exc, _HF_AUTH_CLASS_NAMES):
        return SanitizedError("MODEL_DOWNLOAD_AUTH", MODEL_DOWNLOAD_AUTH_MESSAGE)
    if _has_class_name(exc, _HF_NOT_FOUND_CLASS_NAMES):
        return SanitizedError("MODEL_DOWNLOAD_NOT_FOUND", MODEL_DOWNLOAD_NOT_FOUND_MESSAGE)

    response = getattr(exc, "response", None)
    status_code = getattr(response, "status_code", None)
    if _has_class_name(exc, frozenset({"HfHubHTTPError", "HTTPStatusError"})) or isinstance(
        status_code, int
    ):
        if status_code in {401, 403}:
            return SanitizedError("MODEL_DOWNLOAD_AUTH", MODEL_DOWNLOAD_AUTH_MESSAGE)
        if status_code == 404:
            return SanitizedError("MODEL_DOWNLOAD_NOT_FOUND", MODEL_DOWNLOAD_NOT_FOUND_MESSAGE)
        if status_code == 429:
            return SanitizedError("MODEL_DOWNLOAD_RATE_LIMIT", MODEL_DOWNLOAD_RATE_LIMIT_MESSAGE)
        return SanitizedError("MODEL_DOWNLOAD_HF_ERROR", MODEL_DOWNLOAD_HF_ERROR_MESSAGE)

    message = str(exc).lower()
    if "repository not found" in message or "404 client error" in message:
        return SanitizedError("MODEL_DOWNLOAD_NOT_FOUND", MODEL_DOWNLOAD_NOT_FOUND_MESSAGE)
    if "401 client error" in message or "403 client error" in message or "gated repo" in message:
        return SanitizedError("MODEL_DOWNLOAD_AUTH", MODEL_DOWNLOAD_AUTH_MESSAGE)
    return None


def sanitize_model_download_error_detail(exc: BaseException) -> SanitizedError:
    """Map a Transcription Model download exception to a stable error code and English message."""
    chain = _iter_exception_chain(exc)

    if any(_is_disk_full_error(err) for err in chain):
        return SanitizedError("MODEL_DOWNLOAD_DISK_FULL", MODEL_DOWNLOAD_DISK_FULL_MESSAGE)
    if any(_is_offline_error(err) for err in chain):
        return SanitizedError("MODEL_DOWNLOAD_OFFLINE", MODEL_DOWNLOAD_OFFLINE_MESSAGE)
    if any(_is_timeout_error(err) for err in chain):
        return SanitizedError("MODEL_DOWNLOAD_TIMEOUT", MODEL_DOWNLOAD_TIMEOUT_MESSAGE)
    if any(_is_network_error(err) for err in chain):
        return SanitizedError("MODEL_DOWNLOAD_NETWORK", MODEL_DOWNLOAD_NETWORK_MESSAGE)

    for err in chain:
        hf_error = _classify_hf_error(err)
        if hf_error is not None:
            return hf_error

    if any(_is_permission_error(err) for err in chain):
        return SanitizedError("MODEL_DOWNLOAD_PERMISSION_DENIED", MODEL_DOWNLOAD_PERMISSION_MESSAGE)

    return SanitizedError("MODEL_DOWNLOAD_FAILED", MODEL_DOWNLOAD_GENERIC_MESSAGE)


def _is_cuda_oom_error(exc: BaseException) -> bool:
    message = str(exc).lower()
    return "cuda" in message and "out of memory" in message


def _is_cuda_runtime_error(exc: BaseException) -> bool:
    message = str(exc).lower()
    return any(phrase in message for phrase in _CUDA_RUNTIME_PHRASES)


def _is_missing_local_model_error(exc: BaseException) -> bool:
    if _has_class_name(exc, frozenset({"LocalEntryNotFoundError"})):
        return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _MODEL_MISSING_PHRASES)


def _is_invalid_media_error(exc: BaseException) -> bool:
    if isinstance(exc, (InvalidMediaError, av.error.FFmpegError)):
        return True
    message = str(exc).lower()
    return any(phrase in message for phrase in _INVALID_MEDIA_PHRASES)


def sanitize_transcription_error_detail(exc: BaseException) -> SanitizedError:
    """Map a File transcription exception to a stable error code and English message."""
    chain = _iter_exception_chain(exc)

    if any(_is_disk_full_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_DISK_FULL", TRANSCRIPTION_DISK_FULL_MESSAGE)
    if any(_is_permission_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_PERMISSION_DENIED", TRANSCRIPTION_PERMISSION_MESSAGE)
    if any(_is_cuda_oom_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_CUDA_OOM", TRANSCRIPTION_CUDA_OOM_MESSAGE)
    if any(_is_cuda_runtime_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_CUDA_RUNTIME", TRANSCRIPTION_CUDA_RUNTIME_MESSAGE)
    if any(_is_missing_local_model_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_MODEL_MISSING", TRANSCRIPTION_MODEL_MISSING_MESSAGE)
    if any(_is_invalid_media_error(err) for err in chain):
        return SanitizedError("TRANSCRIPTION_INVALID_MEDIA", TRANSCRIPTION_INVALID_MEDIA_MESSAGE)

    return SanitizedError("TRANSCRIPTION_FAILED", TRANSCRIPTION_GENERIC_MESSAGE)
