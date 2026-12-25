from faster_whisper.tokenizer import _LANGUAGE_CODES  # type: ignore[import-untyped]

from infinitescribe.schemas.file import FileLanguage


def test_file_language_matches_faster_whisper_language_codes() -> None:
    expected = set(_LANGUAGE_CODES)
    actual = {lang.value for lang in FileLanguage}

    assert len(expected) == 100
    assert actual == expected
