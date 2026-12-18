from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy import URL

DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024  # 500 MB


class Settings(BaseSettings):
    """Application settings loaded from the environment and an optional .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        env_prefix="MYSCRIBE_",
        extra="ignore",
    )

    app_name: str = "MyScribe API"
    api_v1_prefix: str = "/api/v1"
    cors_origins: list[str] = Field(default_factory=lambda: ["http://localhost:5173"])

    db_host: str = "localhost"
    db_port: int = 5432
    db_name: str = "myscribe"
    db_user: str = "myscribe"
    db_password: str = "myscribe"  # noqa: S105 - local development default

    storage_dir: Path = Path("storage")
    max_upload_size_bytes: int = Field(default=DEFAULT_MAX_UPLOAD_SIZE_BYTES, gt=0)
    whisper_cache_dir: Path | None = None

    @property
    def database_url(self) -> URL:
        """Async SQLAlchemy URL assembled from the database settings."""
        return URL.create(
            drivername="postgresql+asyncpg",
            username=self.db_user,
            password=self.db_password,
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )


@lru_cache
def get_settings() -> Settings:
    """Return the process-wide settings instance."""
    return Settings()
