import math
import shutil
import struct
import wave
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from app.core.config import Settings
from app.dependencies import get_media_probe
from app.main import create_app
from app.services.media import FfprobeMediaProbe, InvalidMediaError, MediaProbe


class FakeMediaProbe:
    """Test double for media probing and ffmpeg availability."""

    def __init__(self, *, ffmpeg_available: bool = True, duration_seconds: float = 12.5) -> None:
        self._ffmpeg_available = ffmpeg_available
        self._duration_seconds = duration_seconds

    def is_ffmpeg_available(self) -> bool:
        return self._ffmpeg_available

    def probe_duration(self, path: Path) -> float:  # noqa: ARG002
        return self._duration_seconds


async def test_capabilities_reports_ffmpeg_and_locally_cached_models(tmp_path: Path) -> None:
    # Populate a fake HuggingFace hub cache with only "base" and a direct "small" model dir.
    hf_base_snapshot = tmp_path / "models--Systran--faster-whisper-base" / "snapshots" / "abc123"
    hf_base_snapshot.mkdir(parents=True)
    (hf_base_snapshot / "model.bin").write_bytes(b"weights")

    direct_small = tmp_path / "small"
    direct_small.mkdir(parents=True)
    (direct_small / "model.bin").write_bytes(b"weights")

    settings = Settings(whisper_cache_dir=tmp_path)
    app = create_app(settings)
    fake_probe: MediaProbe = FakeMediaProbe(ffmpeg_available=True)
    app.dependency_overrides[get_media_probe] = lambda: fake_probe

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    assert response.json() == {
        "ffmpeg_available": True,
        "whisper_cache_dir": str(tmp_path),
        "models": [
            {"name": "tiny", "available": False},
            {"name": "base", "available": True},
            {"name": "small", "available": True},
            {"name": "medium", "available": False},
            {"name": "large-v3", "available": False},
            {"name": "large-v3-turbo", "available": False},
        ],
    }


async def test_capabilities_reports_ffmpeg_unavailable(tmp_path: Path) -> None:
    settings = Settings(whisper_cache_dir=tmp_path)
    app = create_app(settings)
    fake_probe: MediaProbe = FakeMediaProbe(ffmpeg_available=False)
    app.dependency_overrides[get_media_probe] = lambda: fake_probe

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    data = response.json()
    assert data["ffmpeg_available"] is False
    assert data["whisper_cache_dir"] == str(tmp_path)
    assert all(model["available"] is False for model in data["models"])


@pytest.mark.skipif(
    shutil.which("ffprobe") is None,
    reason="ffprobe binary not installed",
)
def test_ffprobe_media_probe_reads_real_wav_and_rejects_invalid_bytes(tmp_path: Path) -> None:
    wav_path = tmp_path / "tone.wav"
    sample_rate = 8000
    num_samples = 4000  # 0.5 seconds
    with wave.open(str(wav_path), "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        frames = b"".join(
            struct.pack("<h", int(1000 * math.sin(2 * math.pi * 440 * i / sample_rate)))
            for i in range(num_samples)
        )
        wav_file.writeframes(frames)

    probe = FfprobeMediaProbe()
    duration = probe.probe_duration(wav_path)
    assert duration == pytest.approx(0.5, abs=0.05)

    invalid_path = tmp_path / "corrupt.mp3"
    invalid_path.write_text("not really an mp3")
    with pytest.raises(InvalidMediaError):
        probe.probe_duration(invalid_path)
