import math
import shutil
import struct
import sys
import types
import wave
from pathlib import Path

import pytest
from httpx import ASGITransport, AsyncClient

from infinitescribe.core.config import Settings
from infinitescribe.dependencies import get_compute_device_probe, get_media_probe
from infinitescribe.main import create_app
from infinitescribe.schemas.file import FileLanguage
from infinitescribe.schemas.system import (
    MODEL_ESTIMATED_SIZES_BYTES,
    ComputeDevice,
    TranscriptionModel,
)
from infinitescribe.services.media import (
    ComputeDeviceProbe,
    ComputeDeviceStatus,
    CTranslate2ComputeDeviceProbe,
    InvalidMediaError,
    MediaProbe,
    PyAvMediaProbe,
)
from infinitescribe.services.transcription import FasterWhisperTranscriptionRunner


class FakeMediaProbe:
    """Test double for media duration probing."""

    def __init__(self, *, duration_seconds: float = 12.5) -> None:
        self._duration_seconds = duration_seconds

    def probe_duration(self, path: Path) -> float:  # noqa: ARG002
        return self._duration_seconds


class FakeComputeDeviceProbe:
    """Test double for CUDA / CPU compute probing."""

    def __init__(self, status: ComputeDeviceStatus) -> None:
        self._status = status

    def probe(self) -> ComputeDeviceStatus:
        return self._status


async def test_capabilities_reports_locally_cached_models(tmp_path: Path) -> None:
    # Populate a fake HuggingFace hub cache with only "base" and a direct "small" model dir.
    hf_base_snapshot = tmp_path / "models--Systran--faster-whisper-base" / "snapshots" / "abc123"
    hf_base_snapshot.mkdir(parents=True)
    (hf_base_snapshot / "model.bin").write_bytes(b"weights")

    direct_small = tmp_path / "small"
    direct_small.mkdir(parents=True)
    (direct_small / "model.bin").write_bytes(b"weights")

    storage_dir = tmp_path / "uploads"
    settings = Settings(
        whisper_cache_dir=tmp_path,
        storage_dir=storage_dir,
        max_upload_size_bytes=250 * 1024 * 1024,
    )
    app = create_app(settings)
    fake_probe: MediaProbe = FakeMediaProbe()
    fake_compute: ComputeDeviceProbe = FakeComputeDeviceProbe(
        ComputeDeviceStatus(device=ComputeDevice.CUDA, cuda_device_count=1, warning=None)
    )
    app.dependency_overrides[get_media_probe] = lambda: fake_probe
    app.dependency_overrides[get_compute_device_probe] = lambda: fake_compute

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    assert response.json() == {
        "whisper_cache_dir": str(tmp_path),
        "models": [
            {
                "name": model.value,
                "available": model in {TranscriptionModel.BASE, TranscriptionModel.SMALL},
                "estimated_size_bytes": MODEL_ESTIMATED_SIZES_BYTES[model],
                "download_status": "idle",
                "downloaded_bytes": 0,
                "total_bytes": None,
                "progress_percent": 0,
                "error_message": None,
            }
            for model in TranscriptionModel
        ],
        "compute_device": "cuda",
        "cuda_device_count": 1,
        "compute_warning": None,
        "storage_dir": str(storage_dir),
        "max_upload_size_bytes": 250 * 1024 * 1024,
    }


async def test_capabilities_omits_ffmpeg_available(tmp_path: Path) -> None:
    settings = Settings(whisper_cache_dir=tmp_path)
    app = create_app(settings)
    fake_probe: MediaProbe = FakeMediaProbe()
    fake_compute: ComputeDeviceProbe = FakeComputeDeviceProbe(
        ComputeDeviceStatus(device=ComputeDevice.CPU, cuda_device_count=0, warning=None)
    )
    app.dependency_overrides[get_media_probe] = lambda: fake_probe
    app.dependency_overrides[get_compute_device_probe] = lambda: fake_compute

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    data = response.json()
    assert "ffmpeg_available" not in data
    assert data["whisper_cache_dir"] == str(tmp_path)
    assert data["compute_device"] == "cpu"
    assert data["cuda_device_count"] == 0
    assert data["compute_warning"] is None
    assert data["storage_dir"] == str(settings.storage_dir)
    assert data["max_upload_size_bytes"] == settings.max_upload_size_bytes
    assert all(model["available"] is False for model in data["models"])


async def test_capabilities_detects_large_v3_turbo_under_mobiuslabsgmbh_cache(
    tmp_path: Path,
) -> None:
    turbo_snapshot = (
        tmp_path / "models--mobiuslabsgmbh--faster-whisper-large-v3-turbo" / "snapshots" / "rev1"
    )
    turbo_snapshot.mkdir(parents=True)
    (turbo_snapshot / "model.bin").write_bytes(b"weights")

    settings = Settings(whisper_cache_dir=tmp_path)
    app = create_app(settings)
    app.dependency_overrides[get_media_probe] = lambda: FakeMediaProbe()
    app.dependency_overrides[get_compute_device_probe] = lambda: FakeComputeDeviceProbe(
        ComputeDeviceStatus(device=ComputeDevice.CPU, cuda_device_count=0, warning=None)
    )

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    availability = {model["name"]: model["available"] for model in response.json()["models"]}
    assert availability["large-v3-turbo"] is True
    assert availability["large-v3"] is False


async def test_capabilities_ignores_legacy_systran_cache_dir_for_large_v3_turbo(
    tmp_path: Path,
) -> None:
    wrong_snapshot = (
        tmp_path / "models--Systran--faster-whisper-large-v3-turbo" / "snapshots" / "rev1"
    )
    wrong_snapshot.mkdir(parents=True)
    (wrong_snapshot / "model.bin").write_bytes(b"weights")

    settings = Settings(whisper_cache_dir=tmp_path)
    app = create_app(settings)
    app.dependency_overrides[get_media_probe] = lambda: FakeMediaProbe()
    app.dependency_overrides[get_compute_device_probe] = lambda: FakeComputeDeviceProbe(
        ComputeDeviceStatus(device=ComputeDevice.CPU, cuda_device_count=0, warning=None)
    )

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        response = await client.get("/api/v1/system/capabilities")

    assert response.status_code == 200
    availability = {model["name"]: model["available"] for model in response.json()["models"]}
    assert availability["large-v3-turbo"] is False


async def test_capabilities_reports_cuda_probe_outcomes(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    storage_dir = tmp_path / "storage"
    settings = Settings(
        whisper_cache_dir=tmp_path,
        storage_dir=storage_dir,
        max_upload_size_bytes=123_456,
    )
    app = create_app(settings)
    app.dependency_overrides[get_media_probe] = lambda: FakeMediaProbe()

    def set_fake_ctranslate2(count_fn: object) -> None:
        fake_mod = types.ModuleType("ctranslate2")
        fake_mod.get_cuda_device_count = count_fn  # type: ignore[attr-defined]
        monkeypatch.setitem(sys.modules, "ctranslate2", fake_mod)

    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        # 1. CUDA available
        set_fake_ctranslate2(lambda: 2)
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cuda"
        assert body["cuda_device_count"] == 2
        assert body["compute_warning"] is None
        assert body["storage_dir"] == str(storage_dir)
        assert body["max_upload_size_bytes"] == 123_456

        # 2. CPU-only (no nvidia-smi)
        set_fake_ctranslate2(lambda: 0)
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 0
        assert body["compute_warning"] is None

        # 3. nvidia-smi present without CUDA runtime
        set_fake_ctranslate2(lambda: 0)
        monkeypatch.setattr(
            shutil, "which", lambda name: "/usr/bin/nvidia-smi" if name == "nvidia-smi" else None
        )
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 0
        assert body["compute_warning"] is not None
        assert "nvidia-smi" in body["compute_warning"]

        # 4. CUDA probe raises error
        def _boom() -> int:
            msg = "libcuda.so missing"
            raise RuntimeError(msg)

        set_fake_ctranslate2(_boom)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 0
        assert body["compute_warning"] is not None
        assert "libcuda.so missing" in body["compute_warning"]

        # 5. Prior CUDA OOM fallback on the transcription runner
        set_fake_ctranslate2(lambda: 1)
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        app.state.transcription_runner._cuda_oom_fallback = True
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 1
        assert body["compute_warning"] is not None
        assert "out-of-memory" in body["compute_warning"].lower()


def test_ctranslate2_probe_reports_oom_fallback_even_with_zero_devices(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    fake_mod = types.ModuleType("ctranslate2")
    fake_mod.get_cuda_device_count = lambda: 0  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "ctranslate2", fake_mod)
    monkeypatch.setattr(shutil, "which", lambda _name: None)

    probe = CTranslate2ComputeDeviceProbe(cuda_oom_fallback=lambda: True)
    status = probe.probe()
    assert status.device == ComputeDevice.CPU
    assert status.cuda_device_count == 0
    assert status.warning is not None
    assert "out-of-memory" in status.warning.lower()


def test_faster_whisper_runner_records_cuda_oom_fallback_on_load_error(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    assert runner.cuda_oom_fallback_occurred is False

    calls: list[str] = []

    class _FakeWhisperModel:
        def __init__(self, _source: str, *, device: str, **_kwargs: object) -> None:
            calls.append(device)
            if device == "auto":
                msg = "CUDA failed with error out of memory"
                raise RuntimeError(msg)

        def transcribe(self, _path: str, **_kwargs: object) -> tuple[list[object], object]:
            return ([], object())

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _FakeWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    segments = runner.transcribe(
        tmp_path / "audio.wav",
        language=FileLanguage.EN,
        model_name=TranscriptionModel.BASE,
    )
    assert segments == []
    assert calls == ["auto", "cpu"]
    assert runner.cuda_oom_fallback_occurred is True


def test_pyav_media_probe_reads_real_wav_and_rejects_invalid_bytes(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Ensure probing succeeds even without ffmpeg/ffprobe on PATH.
    monkeypatch.setattr(shutil, "which", lambda _name: None)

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

    probe: MediaProbe = PyAvMediaProbe()
    duration = probe.probe_duration(wav_path)
    assert duration == pytest.approx(0.5, abs=0.05)

    invalid_path = tmp_path / "corrupt.mp3"
    invalid_path.write_text("not really an mp3")
    with pytest.raises(InvalidMediaError):
        probe.probe_duration(invalid_path)

    empty_wav_path = tmp_path / "empty.wav"
    with wave.open(str(empty_wav_path), "wb") as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(sample_rate)
        wav_file.writeframes(b"")
    with pytest.raises(InvalidMediaError):
        probe.probe_duration(empty_wav_path)
