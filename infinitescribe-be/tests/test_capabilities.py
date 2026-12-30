import ctypes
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
                "error_code": None,
                "error_params": None,
            }
            for model in TranscriptionModel
        ],
        "compute_device": "cuda",
        "cuda_device_count": 1,
        "compute_warning": None,
        "compute_warning_code": None,
        "compute_warning_params": None,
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


@pytest.mark.parametrize(
    ("relative_model_bin", "expected_available"),
    [
        ("models--mobiuslabsgmbh--faster-whisper-large-v3-turbo/snapshots/rev1/model.bin", True),
        ("faster-whisper-large-v3-turbo/model.bin", True),
        ("large-v3-turbo/model.bin", True),
        ("models--Systran--faster-whisper-large-v3-turbo/snapshots/rev1/model.bin", False),
    ],
)
async def test_capabilities_large_v3_turbo_cache_detection(
    tmp_path: Path,
    relative_model_bin: str,
    expected_available: bool,
) -> None:
    model_bin = tmp_path / relative_model_bin
    model_bin.parent.mkdir(parents=True)
    model_bin.write_bytes(b"weights")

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
    assert availability["large-v3-turbo"] is expected_available
    assert availability["large-v3"] is False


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
        # 1. CUDA available (both CUDA 12 and cuDNN 9 libraries load)
        set_fake_ctranslate2(lambda: 2)
        monkeypatch.setattr(ctypes, "CDLL", lambda _name: object())
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cuda"
        assert body["cuda_device_count"] == 2
        assert body["compute_warning"] is None
        assert body["compute_warning_code"] is None
        assert body["compute_warning_params"] is None
        assert body["storage_dir"] == str(storage_dir)
        assert body["max_upload_size_bytes"] == 123_456

        # 1b. CUDA device detected, but required CUDA 12 (cuBLAS 12) library is missing
        monkeypatch.setattr(sys, "platform", "win32")

        def _missing_cublas(name: str) -> object:
            if name == "cublas64_12.dll":
                msg = "Could not find module 'cublas64_12.dll'"
                raise FileNotFoundError(msg)
            return object()

        monkeypatch.setattr(ctypes, "CDLL", _missing_cublas)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 2
        assert body["compute_warning"] is not None
        assert body["compute_warning_code"] == "CUDA_MISSING_LIBRARY"
        assert body["compute_warning_params"] == {"library": "cublas64_12.dll"}
        assert "cublas64_12.dll" in body["compute_warning"]
        assert "CUDA 12" in body["compute_warning"]
        assert "CPU" in body["compute_warning"]

        # 2. CPU-only (no nvidia-smi)
        set_fake_ctranslate2(lambda: 0)
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 0
        assert body["compute_warning"] is None
        assert body["compute_warning_code"] is None
        assert body["compute_warning_params"] is None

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
        assert body["compute_warning_code"] == "CUDA_NVIDIA_SMI_NO_DEVICES"
        assert body["compute_warning_params"] is None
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
        assert body["compute_warning_code"] == "CUDA_PROBE_FAILED"
        assert body["compute_warning_params"] == {"error": "libcuda.so missing"}
        assert "libcuda.so missing" in body["compute_warning"]

        # 5. Prior CUDA OOM fallback on the transcription runner
        set_fake_ctranslate2(lambda: 1)
        monkeypatch.setattr(ctypes, "CDLL", lambda _name: object())
        monkeypatch.setattr(shutil, "which", lambda _name: None)
        app.state.transcription_runner._cuda_oom_fallback = True
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 1
        assert body["compute_warning"] is not None
        assert body["compute_warning_code"] == "CUDA_OOM_FALLBACK"
        assert body["compute_warning_params"] is None
        assert "out-of-memory" in body["compute_warning"].lower()

        # 6. Prior non-OOM CUDA/cuDNN runtime fallback on the transcription runner
        app.state.transcription_runner._cuda_oom_fallback = False
        app.state.transcription_runner._cuda_runtime_fallback_error = (
            "Library cudnn_cnn64_9.dll is not found"
        )
        res = await client.get("/api/v1/system/capabilities")
        assert res.status_code == 200
        body = res.json()
        assert body["compute_device"] == "cpu"
        assert body["cuda_device_count"] == 1
        assert body["compute_warning"] is not None
        assert body["compute_warning_code"] == "CUDA_RUNTIME_FALLBACK"
        assert body["compute_warning_params"] == {"error": "Library cudnn_cnn64_9.dll is not found"}
        assert "cudnn_cnn64_9.dll" in body["compute_warning"]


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


@pytest.mark.parametrize(
    ("platform_name", "expected_lib"),
    [
        ("win32", "cublas64_12.dll"),
        ("linux", "libcublas.so.12"),
    ],
)
def test_ctranslate2_probe_verifies_platform_cublas12_library(
    monkeypatch: pytest.MonkeyPatch,
    platform_name: str,
    expected_lib: str,
) -> None:
    fake_mod = types.ModuleType("ctranslate2")
    fake_mod.get_cuda_device_count = lambda: 1  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "ctranslate2", fake_mod)
    monkeypatch.setattr(sys, "platform", platform_name)

    # 1. cuBLAS 12 loads -> CUDA is reported with no warning (cuDNN is not probed).
    loaded: list[str] = []

    def _recording_loader(name: str) -> object:
        loaded.append(name)
        return object()

    ok_probe = CTranslate2ComputeDeviceProbe(library_loader=_recording_loader)
    ok_status = ok_probe.probe()
    assert ok_status.device == ComputeDevice.CUDA
    assert ok_status.cuda_device_count == 1
    assert ok_status.warning is None
    assert loaded == [expected_lib]

    # 2. cuBLAS 12 missing -> CPU with warning naming the missing library.
    def _failing_loader(name: str) -> object:
        msg = f"cannot open shared object file: {name}"
        raise OSError(msg)

    missing_probe = CTranslate2ComputeDeviceProbe(library_loader=_failing_loader)
    missing_status = missing_probe.probe()
    assert missing_status.device == ComputeDevice.CPU
    assert missing_status.cuda_device_count == 1
    assert missing_status.warning is not None
    assert expected_lib in missing_status.warning
    assert "CUDA 12" in missing_status.warning
    assert "CPU" in missing_status.warning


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


@pytest.mark.parametrize(
    "error_message",
    [
        "Library cublas64_12.dll is not found or cannot be loaded",
        "Library libcudnn_ops.so.9 is not found or cannot be loaded",
        "CUDA failed with error insufficient driver",
    ],
)
def test_faster_whisper_runner_falls_back_to_cpu_on_cuda_load_error_and_sticks(
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
    error_message: str,
) -> None:
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_calls: list[tuple[str, str, str]] = []

    class _FakeWhisperModel:
        def __init__(
            self,
            source: str,
            *,
            device: str,
            compute_type: str,
            **_kwargs: object,
        ) -> None:
            init_calls.append((source, device, compute_type))
            if device == "auto":
                raise RuntimeError(error_message)

        def transcribe(self, _path: str, **_kwargs: object) -> tuple[list[object], object]:
            return ([], object())

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _FakeWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    assert (
        runner.transcribe(
            tmp_path / "a.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
        == []
    )
    # Reuses cached CPU model for same model name.
    assert (
        runner.transcribe(
            tmp_path / "b.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
        == []
    )
    # Stays on CPU (int8) for other models for the rest of the session.
    assert (
        runner.transcribe(
            tmp_path / "c.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.SMALL,
        )
        == []
    )

    assert init_calls == [
        ("base", "auto", "default"),
        ("base", "cpu", "int8"),
        ("small", "cpu", "int8"),
    ]
    assert runner.cuda_oom_fallback_occurred is False


def test_faster_whisper_runner_falls_back_on_transcribe_error_and_evicts_cuda_model(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_calls: list[tuple[str, str, str]] = []
    transcribe_devices: list[str] = []

    class _FakeWhisperModel:
        def __init__(
            self,
            source: str,
            *,
            device: str,
            compute_type: str,
            **_kwargs: object,
        ) -> None:
            self.device = device
            init_calls.append((source, device, compute_type))

        def transcribe(self, _path: str, **_kwargs: object) -> tuple[list[object], object]:
            transcribe_devices.append(self.device)
            if self.device == "auto":
                msg = "Library cudnn_ops64_9.dll is not found or cannot be loaded"
                raise RuntimeError(msg)
            return ([], object())

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _FakeWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    assert (
        runner.transcribe(
            tmp_path / "a.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
        == []
    )
    # Second call reuses the CPU model and never touches the broken CUDA model.
    assert (
        runner.transcribe(
            tmp_path / "b.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
        == []
    )
    # Another model loads directly on CPU (int8).
    assert (
        runner.transcribe(
            tmp_path / "c.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.SMALL,
        )
        == []
    )

    assert init_calls == [
        ("base", "auto", "default"),
        ("base", "cpu", "int8"),
        ("small", "cpu", "int8"),
    ]
    assert transcribe_devices == ["auto", "cpu", "cpu", "cpu"]


def test_faster_whisper_runner_evicts_broken_cuda_model_even_if_cpu_reload_fails(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_calls: list[tuple[str, str]] = []
    cpu_load_attempts = 0

    class _FakeWhisperModel:
        def __init__(self, source: str, *, device: str, **_kwargs: object) -> None:
            nonlocal cpu_load_attempts
            self.device = device
            init_calls.append((source, device))
            if device == "cpu":
                cpu_load_attempts += 1
                if cpu_load_attempts == 1:
                    msg = "temporary cpu load failure"
                    raise RuntimeError(msg)

        def transcribe(self, _path: str, **_kwargs: object) -> tuple[list[object], object]:
            if self.device == "auto":
                msg = "Library cublas64_12.dll is not found or cannot be loaded"
                raise RuntimeError(msg)
            return ([], object())

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _FakeWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    with pytest.raises(RuntimeError, match="temporary cpu load failure"):
        runner.transcribe(
            tmp_path / "a.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )

    # Next call must NOT reuse the broken CUDA model; it loads CPU directly.
    assert (
        runner.transcribe(
            tmp_path / "b.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
        == []
    )
    assert init_calls == [("base", "auto"), ("base", "cpu"), ("base", "cpu")]


def test_faster_whisper_runner_does_not_fallback_on_non_cuda_errors(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_devices: list[str] = []

    class _FakeWhisperModel:
        def __init__(self, _source: str, *, device: str, **_kwargs: object) -> None:
            init_devices.append(device)
            msg = "corrupt model.bin"
            raise RuntimeError(msg)

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _FakeWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    with pytest.raises(RuntimeError, match=r"corrupt model\.bin"):
        runner.transcribe(
            tmp_path / "a.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
    assert init_devices == ["auto"]


def test_faster_whisper_runner_ignores_cuda_in_audio_filename_and_avoids_double_cpu_retry(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # 1. Audio filename containing "cuda" must not trigger CUDA fallback on missing file error.
    runner = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_devices: list[str] = []

    class _MissingAudioWhisperModel:
        def __init__(self, _source: str, *, device: str, **_kwargs: object) -> None:
            init_devices.append(device)

        def transcribe(self, path: str, **_kwargs: object) -> tuple[list[object], object]:
            raise FileNotFoundError(2, "No such file or directory", path)

    fake_fw = types.ModuleType("faster_whisper")
    fake_fw.WhisperModel = _MissingAudioWhisperModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw)

    with pytest.raises(FileNotFoundError):
        runner.transcribe(
            tmp_path / "cuda_talk.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
    assert init_devices == ["auto"]

    # 2. If load already fell back to CPU, a runtime error in transcribe must not retry CPU twice.
    runner2 = FasterWhisperTranscriptionRunner(cache_dir=tmp_path)
    init_devices2: list[str] = []

    class _FallbackThenFailModel:
        def __init__(self, _source: str, *, device: str, **_kwargs: object) -> None:
            init_devices2.append(device)
            if device == "auto":
                msg = "Library cublas64_12.dll is not found or cannot be loaded"
                raise RuntimeError(msg)

        def transcribe(self, _path: str, **_kwargs: object) -> tuple[list[object], object]:
            msg = "CUDA error should not cause a second CPU load"
            raise RuntimeError(msg)

    fake_fw2 = types.ModuleType("faster_whisper")
    fake_fw2.WhisperModel = _FallbackThenFailModel  # type: ignore[attr-defined]
    monkeypatch.setitem(sys.modules, "faster_whisper", fake_fw2)

    with pytest.raises(RuntimeError, match="second CPU load"):
        runner2.transcribe(
            tmp_path / "a.wav",
            language=FileLanguage.EN,
            model_name=TranscriptionModel.BASE,
        )
    assert init_devices2 == ["auto", "cpu"]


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
