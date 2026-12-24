from functools import lru_cache
from pathlib import Path

from platformdirs import user_data_path
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL, make_url

DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024  # 500 MB
DEFAULT_SQLITE_FILENAME = "infinitescribe.db"


def _default_data_dir() -> Path:
    return user_data_path("InfiniteScribe", appauthor=False)


class Settings(BaseSettings):
    """Application settings loaded from the environment and an optional .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="INFINITESCRIBE_",
        extra="ignore",
    )

    app_name: str = "InfiniteScribe API"
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    data_dir: Path = Field(default_factory=_default_data_dir)
    storage_dir: Path = Field(default_factory=lambda: _default_data_dir() / "storage")
    database_url: str | None = None
    auto_migrate: bool = True

    max_upload_size_bytes: int = Field(default=DEFAULT_MAX_UPLOAD_SIZE_BYTES, gt=0)
    whisper_cache_dir: Path | None = None
    static_dir: Path | None = None
    host: str = "127.0.0.1"
    port: int = Field(default=8000, ge=1, le=65535)

    @model_validator(mode="after")
    def _derive_storage_dir(self) -> "Settings":
        if "storage_dir" not in self.model_fields_set:
            self.storage_dir = self.data_dir / "storage"
        return self

    @property
    def resolved_database_url(self) -> URL:
        """Async SQLAlchemy URL for the configured SQLite database."""
        if self.database_url is not None:
            return make_url(self.database_url)
        return URL.create(
            drivername="sqlite+aiosqlite",
            database=str(self.data_dir / DEFAULT_SQLITE_FILENAME),
        )


def sqlite_database_path(url: URL) -> Path | None:
    """Return the filesystem path for a file-backed SQLite URL, or None otherwise."""
    if url.get_backend_name() != "sqlite":
        return None
    if not url.database or url.database == ":memory:":
        return None
    return Path(url.database)


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
