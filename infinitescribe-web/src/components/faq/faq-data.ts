export interface FaqItem {
  readonly id: string
  readonly question: string
  readonly answer: string
}

export const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'offline-privacy',
    question:
      'Does InfiniteScribe work completely offline without uploading recordings?',
    answer:
      'Yes. InfiniteScribe runs entirely on your own machine with embedded SQLite, a local FastAPI backend, and faster-whisper. After downloading a Transcription Model in Settings, your audio and video Files, models, and Transcripts stay on local storage with no accounts, telemetry, or cloud uploads.',
  },
  {
    id: 'open-source-license',
    question: 'Is InfiniteScribe free and open source?',
    answer:
      'Yes. InfiniteScribe is free to self-host and released under the GNU Affero General Public License v3.0 (AGPL-3.0-only) with no usage limits, per-minute billing, or paid tiers. You can inspect, modify, and run the full source code from the GitHub repository.',
  },
  {
    id: 'models-and-languages',
    question:
      'Which Transcription Models and languages does InfiniteScribe support?',
    answer:
      'InfiniteScribe supports six local faster-whisper Transcription Models: tiny, base, small, medium, large-v3, and large-v3-turbo, covering 100 languages (including English, Indonesian, Spanish, Japanese, Korean, French, German, Portuguese, Arabic, and Hindi). When uploading a File, choose your language and save your preferred Transcription Model and language in Settings.',
  },
  {
    id: 'hardware-gpu',
    question: 'Do I need a GPU to run InfiniteScribe?',
    answer:
      'No. InfiniteScribe automatically uses an NVIDIA GPU via CUDA when available, and runs on CPU when no CUDA GPU is present (including on macOS). If a Transcription Model runs out of GPU memory, InfiniteScribe catches the error and retries automatically on CPU with int8 quantization.',
  },
  {
    id: 'file-formats',
    question: 'What audio and video File formats are supported?',
    answer:
      'InfiniteScribe accepts six audio formats (MP3, WAV, M4A, OGG, FLAC, AAC) and four video formats (WebM, MP4, MOV, MKV), validated locally with built-in PyAV — no separate ffmpeg install required. The default upload limit is 500 MB per File and can be adjusted in your backend environment configuration.',
  },
  {
    id: 'export-formats',
    question: 'What Transcript export formats does InfiniteScribe support?',
    answer:
      'You can export any completed Transcript as SRT, CSV, or TXT, or select multiple formats at once to download a single .zip archive. Because InfiniteScribe stores word-level timestamps for every Segment, you can adjust max_words, max_duration, max_chars, and sentence_aware rules on the fly without re-transcribing the File.',
  },
]
