import type { BreakReason, TimedWord } from './resegment.ts'
import type { WebLocale } from './i18n.ts'

export interface CopyFaqItem {
  readonly id: string
  readonly question: string
  readonly answer: string
}

export interface CopyQuickstartStep {
  readonly id: string
  readonly stepNumber: string
  readonly title: string
  readonly description: string
  readonly command: string
  readonly note: string
}

export interface CopyQuickstartBadge {
  readonly id: string
  readonly kind: 'language' | 'license'
  readonly label: string
  readonly code: string
  readonly detail: string
}

export interface CopyWalkthroughStage {
  readonly id: 'upload' | 'transcribe' | 'review' | 'export'
  readonly step: number
  readonly shortLabel: string
  readonly title: string
  readonly description: string
  readonly docHref: string
  readonly docLabel: string
}

export interface CopyMockSegment {
  readonly id: string
  readonly startSeconds: number
  readonly endSeconds: number
  readonly text: string
  readonly isEdited: boolean
}

export interface CopyReviewSegment {
  readonly id: string
  readonly start: number
  readonly end: number
  readonly text: string
  readonly isEdited: boolean
}

export type CopyTreeNode =
  | { readonly kind: 'folder'; readonly name: string; readonly depth: number }
  | {
      readonly kind: 'file'
      readonly name: string
      readonly depth: number
      readonly size: string
      readonly media: 'audio' | 'video'
    }

export interface LandingCopy {
  readonly seo: {
    readonly title: string
    readonly description: string
    readonly webSiteName: string
    readonly howToName: string
    readonly howToDescription: string
    readonly featureList: readonly string[]
    readonly homeLabel: string
    readonly docsLabel: string
  }
  readonly layout: {
    readonly skipToContent: string
    readonly primaryNavAria: string
    readonly docsNav: string
    readonly githubNav: string
    readonly footerTagline: string
    readonly footerDocs: string
    readonly footerGithub: string
    readonly languageSwitcherAria: string
    readonly themeToggleToLight: string
    readonly themeToggleToDark: string
  }
  readonly hero: {
    readonly heading: string
    readonly body: string
    readonly primaryCta: string
    readonly secondaryCta: string
    readonly stats: {
      readonly privacyLabel: string
      readonly privacyValue: string
      readonly languagesLabel: string
      readonly languagesValue: string
      readonly licenseLabel: string
      readonly licenseValue: string
    }
    readonly preview: {
      readonly figureAria: string
      readonly hardwareFallback: string
      readonly projectName: string
      readonly fileName: string
      readonly localOnly: string
      readonly activeSegment: string
      readonly srtFileName: string
      readonly srtSnippet: string
      readonly segments: readonly {
        readonly id: string
        readonly range: string
        readonly text: string
        readonly active: boolean
      }[]
    }
  }
  readonly walkthrough: {
    readonly sectionHeading: string
    readonly windowOfflineBadge: string
    readonly stages: readonly CopyWalkthroughStage[]
    readonly mockFile: {
      readonly projectName: string
      readonly folderPath: readonly [string, string]
      readonly fileName: string
      readonly fileStem: string
      readonly sizeLabel: string
      readonly durationSeconds: number
      readonly model: string
    }
    readonly initialSegments: readonly CopyMockSegment[]
    readonly upload: {
      readonly depthBadge: string
      readonly folderTreeAria: string
      readonly siblingFolderTop: string
      readonly siblingFolderNested: string
      readonly folderNote: string
      readonly inputModeAria: string
      readonly uploadTab: string
      readonly recordTab: string
      readonly verifiedSuffix: string
      readonly readyBadge: string
      readonly supportedFormatsNote: string
      readonly micReady: string
      readonly recordHintPrefix: string
      readonly recordHintSuffix: string
      readonly modelLabel: string
      readonly languageLabel: string
      readonly languagesSupported: string
      readonly languages: readonly {
        readonly code: string
        readonly label: string
      }[]
      readonly savedLocallyPrefix: string
      readonly queuedBadge: string
    }
    readonly transcribe: {
      readonly localFilesSuffix: string
      readonly hardwareBadge: string
      readonly statusCompleted: string
      readonly statusProcessing: string
      readonly sseStreamLabel: string
      readonly replay: string
      readonly progressAria: string
      readonly savedSegmentsHeading: string
      readonly liveEventsHeading: string
      readonly segmentsSavedSuffix: string
      readonly percentTranscribedSuffix: string
      readonly milestones: readonly {
        readonly threshold: number
        readonly status: string
        readonly percent: number
        readonly note: string
      }[]
    }
    readonly review: {
      readonly pauseAria: string
      readonly playAria: string
      readonly timelineAria: string
      readonly timelineValueTemplate: string
      readonly speedAriaTemplate: string
      readonly heading: string
      readonly subheading: string
      readonly seekAriaTemplate: string
      readonly editTextareaAria: string
      readonly shortcutHint: string
      readonly cancel: string
      readonly save: string
      readonly editedBadge: string
      readonly editAriaTemplate: string
    }
    readonly export: {
      readonly formatsLabel: string
      readonly zipHint: string
      readonly rulesLabel: string
      readonly maxWordsLabel: string
      readonly maxDurationLabel: string
      readonly maxCharsLabel: string
      readonly sentenceAwareLabel: string
      readonly onLabel: string
      readonly offLabel: string
      readonly passagesSuffix: string
      readonly editedCountTemplate: string
    }
  }
  readonly showcase: {
    readonly heading: string
    readonly body: string
    readonly offline: {
      readonly title: string
      readonly paragraphs: readonly string[]
      readonly figureLabel: string
      readonly facts: readonly {
        readonly label: string
        readonly value: string
      }[]
      readonly docLabel: string
      readonly tableHeaderModel: string
      readonly tableHeaderParams: string
      readonly modelTradeoffs: Readonly<Record<string, string>>
      readonly processingUnitLabel: string
      readonly processingUnitValue: string
      readonly processingUnitFallback: string
      readonly languagesLabel: string
      readonly languagesValue: string
      readonly languagesDetail: string
      readonly privacyLabel: string
      readonly privacyValue: string
      readonly privacyDetail: string
    }
    readonly organize: {
      readonly title: string
      readonly paragraphs: readonly string[]
      readonly figureLabel: string
      readonly facts: readonly {
        readonly label: string
        readonly value: string
      }[]
      readonly docLabel: string
      readonly projectName: string
      readonly contentsAriaTemplate: string
      readonly searchLabel: string
      readonly searchPlaceholder: string
      readonly levelPrefix: string
      readonly levelMaxSuffix: string
      readonly defaultHint: string
      readonly noMatchesTemplate: string
      readonly oneMatchTemplate: string
      readonly manyMatchesTemplate: string
      readonly nodes: readonly CopyTreeNode[]
    }
    readonly review: {
      readonly title: string
      readonly paragraphs: readonly string[]
      readonly figureLabel: string
      readonly facts: readonly {
        readonly label: string
        readonly value: string
      }[]
      readonly docLabel: string
      readonly playAria: string
      readonly pauseAria: string
      readonly speedLabel: string
      readonly playFromAriaTemplate: string
      readonly segmentTextAria: string
      readonly save: string
      readonly cancel: string
      readonly shortcutHint: string
      readonly editedBadge: string
      readonly editAriaTemplate: string
      readonly segments: readonly CopyReviewSegment[]
    }
  }
  readonly exportDemo: {
    readonly heading: string
    readonly body: string
    readonly fileStem: string
    readonly controls: {
      readonly maxWords: string
      readonly maxDuration: string
      readonly maxChars: string
      readonly durationUnit: string
    }
    readonly sentenceAwareLabel: string
    readonly resetLabel: string
    readonly timelineHeading: string
    readonly passagesCountTemplate: string
    readonly passagesAria: string
    readonly timeJoiner: string
    readonly charactersSuffix: string
    readonly exportFormatAria: string
    readonly noSplits: string
    readonly oneSplitTemplate: string
    readonly manySplitsTemplate: string
    readonly breakReasons: Readonly<Record<BreakReason, string>>
    readonly sampleWords: readonly TimedWord[]
  }
  readonly quickstart: {
    readonly heading: string
    readonly body: string
    readonly badgesAria: string
    readonly badges: readonly CopyQuickstartBadge[]
    readonly steps: readonly CopyQuickstartStep[]
    readonly copyLabel: string
    readonly copiedLabel: string
    readonly copyAriaTemplate: string
    readonly copiedLiveMessage: string
    readonly footerPromptPrefix: string
    readonly footerPromptSuffix: string
    readonly footerLinkLabel: string
  }
  readonly faq: {
    readonly heading: string
    readonly body: string
    readonly docsLinkLabel: string
    readonly items: readonly CopyFaqItem[]
  }
  readonly closingCta: {
    readonly heading: string
    readonly body: string
    readonly primaryCta: string
    readonly secondaryCta: string
  }
}

export const LAUNCH_COMMAND = 'uvx --python 3.12 infinitescribe'

const ENGLISH_SAMPLE_WORDS: readonly TimedWord[] = (
  [
    ['Every', 0.32, 0.66],
    ['interview', 0.7, 1.25],
    ['we', 1.28, 1.49],
    ['record', 1.54, 1.9],
    ['stays', 1.96, 2.27],
    ['on', 2.33, 2.5],
    ['our', 2.56, 2.84],
    ['laptop.', 2.9, 3.38],
    ['InfiniteScribe', 4.39, 4.89],
    ['transcribes', 4.94, 5.62],
    ['it', 5.65, 5.89],
    ['overnight', 5.94, 6.45],
    ['with', 6.49, 6.77],
    ['large-v3-turbo,', 6.85, 7.61],
    ['and', 7.95, 8.22],
    ['by', 8.27, 8.48],
    ['morning', 8.51, 8.92],
    ['every', 8.96, 9.33],
    ['word', 9.39, 9.67],
    ['has', 9.74, 9.99],
    ['its', 10.04, 10.32],
    ['own', 10.39, 10.63],
    ['timestamp.', 10.69, 11.24],
    ['We', 11.94, 12.17],
    ['tighten', 12.22, 12.7],
    ['the', 12.74, 12.98],
    ['subtitles', 13.06, 13.57],
    ['to', 13.63, 13.8],
    ['forty-two', 13.87, 14.43],
    ['characters,', 14.49, 15.11],
    ['then', 15.44, 15.76],
    ['hand', 15.83, 16.13],
    ['the', 16.19, 16.47],
    ['SRT', 16.56, 16.81],
    ['straight', 16.88, 17.34],
    ['to', 17.41, 17.63],
    ['our', 17.72, 18.0],
    ['editor.', 18.05, 18.44],
  ] as const
).map(([text, start, end]) => ({ text, start, end }))

const INDONESIAN_SAMPLE_WORDS: readonly TimedWord[] = (
  [
    ['Setiap', 0.32, 0.7],
    ['rekaman', 0.74, 1.24],
    ['wawancara', 1.28, 1.88],
    ['tetap', 1.94, 2.28],
    ['aman', 2.32, 2.66],
    ['di', 2.7, 2.86],
    ['laptop', 2.9, 3.3],
    ['kami.', 3.34, 3.74],
    ['InfiniteScribe', 4.35, 5.05],
    ['mentranskripsi', 5.1, 5.9],
    ['semalaman', 5.96, 6.56],
    ['dengan', 6.6, 6.94],
    ['large-v3-turbo,', 7.0, 7.82],
    ['dan', 8.1, 8.34],
    ['paginya', 8.38, 8.86],
    ['setiap', 8.92, 9.32],
    ['kata', 9.38, 9.7],
    ['punya', 9.76, 10.12],
    ['penanda', 10.18, 10.66],
    ['waktu', 10.72, 11.06],
    ['sendiri.', 11.12, 11.58],
    ['Kami', 12.1, 12.4],
    ['rapikan', 12.46, 12.92],
    ['potongan', 12.98, 13.48],
    ['teksnya', 13.54, 13.98],
    ['ke', 14.04, 14.22],
    ['empat', 14.28, 14.62],
    ['puluh', 14.66, 15.0],
    ['dua', 15.04, 15.28],
    ['karakter,', 15.34, 15.92],
    ['lalu', 16.2, 16.5],
    ['kirim', 16.56, 16.88],
    ['SRT', 16.94, 17.24],
    ['langsung', 17.3, 17.78],
    ['ke', 17.84, 18.02],
    ['editor.', 18.08, 18.48],
  ] as const
).map(([text, start, end]) => ({ text, start, end }))

export const LANDING_COPY: Record<WebLocale, LandingCopy> = {
  en: {
    seo: {
      title:
        'InfiniteScribe | Unlimited offline transcription, on your own machine',
      description:
        'Self-hosted, offline audio and video transcription using faster-whisper on your own machine.',
      webSiteName: 'InfiniteScribe',
      howToName: 'Run InfiniteScribe locally',
      howToDescription: `Launch InfiniteScribe locally with ${LAUNCH_COMMAND}, embedded SQLite, built-in PyAV media probing, and in-app faster-whisper Transcription Model downloads.`,
      featureList: [
        'Offline audio and video transcription using faster-whisper',
        'Projects and nested Folders up to 3 levels deep',
        'Word-level timestamps with inline Segment editing and audio seek',
        'Re-segmentation and export to SRT, CSV, TXT, or .zip bundles',
        'CUDA GPU acceleration with automatic CPU fallback',
        'Live transcription progress via Server-Sent Events (SSE)',
      ],
      homeLabel: 'Home',
      docsLabel: 'Docs',
    },
    layout: {
      skipToContent: 'Skip to main content',
      primaryNavAria: 'Primary',
      docsNav: 'Docs',
      githubNav: 'GitHub',
      footerTagline:
        'InfiniteScribe — open-source local audio and video transcription.',
      footerDocs: 'Documentation',
      footerGithub: 'GitHub',
      languageSwitcherAria: 'Display Language',
      themeToggleToLight: 'Switch to light theme',
      themeToggleToDark: 'Switch to dark theme',
    },
    hero: {
      heading: 'Unlimited offline transcription, on your own machine',
      body: 'InfiniteScribe is a self-hosted web app for organizing audio and video Files into Projects and Folders, transcribing them locally with faster-whisper Transcription Models, editing timestamped Segments, and exporting clean Transcripts to SRT, CSV, or TXT.',
      primaryCta: 'Get Started',
      secondaryCta: 'View on GitHub',
      stats: {
        privacyLabel: 'Privacy',
        privacyValue: '100% local',
        languagesLabel: 'Languages',
        languagesValue: '100 languages',
        licenseLabel: 'License',
        licenseValue: 'AGPL-3.0 Open Source',
      },
      preview: {
        figureAria:
          'InfiniteScribe local transcription studio preview showing waveform and timestamped Segments',
        hardwareFallback: 'CUDA / CPU fallback',
        projectName: 'Field Research',
        fileName: 'interview-04.wav',
        localOnly: 'Local only',
        activeSegment: 'Active Segment',
        srtFileName: 'interview-04.srt',
        srtSnippet:
          '2\n00:00:04,600 --> 00:00:10,200\nClick any Segment to seek...',
        segments: [
          {
            id: 'seg-1',
            range: '00:00.0 – 00:04.6',
            text: 'Every recording stays on this workstation while faster-whisper decodes locally.',
            active: false,
          },
          {
            id: 'seg-2',
            range: '00:04.6 – 00:10.2',
            text: 'Click any Segment to jump straight to that timestamp and fix wording inline.',
            active: true,
          },
          {
            id: 'seg-3',
            range: '00:10.2 – 00:15.4',
            text: 'Export the finished Transcript to SRT, CSV, or TXT with custom subtitle pacing.',
            active: false,
          },
        ],
      },
    },
    walkthrough: {
      sectionHeading: 'Product walkthrough',
      windowOfflineBadge: 'Offline on your machine',
      stages: [
        {
          id: 'upload',
          step: 1,
          shortLabel: 'Upload',
          title: 'Upload a File into a Project and Folder',
          description:
            'Drop an audio or video File or record directly in the browser, pick a local Transcription Model and language, and keep everything organized up to 3 Folder levels deep.',
          docHref: '/docs/guides/projects-and-folders/',
          docLabel: 'Projects & Folders guide',
        },
        {
          id: 'transcribe',
          step: 2,
          shortLabel: 'Transcribe',
          title: 'Watch offline transcription stream in real time',
          description:
            'InfiniteScribe runs faster-whisper locally on CUDA GPU or CPU with zero external uploads, pushing live status and progress over Server-Sent Events until the Transcript is saved.',
          docHref: '/docs/guides/transcription-models-and-languages/',
          docLabel: 'Transcription Models guide',
        },
        {
          id: 'review',
          step: 3,
          shortLabel: 'Review & edit',
          title: 'Seek synchronized playback and edit Segments inline',
          description:
            'Click any Segment to jump the audio player straight to its timestamp, adjust playback speed from 0.5× to 2×, and fix wording inline without leaving the Transcript.',
          docHref: '/docs/guides/reviewing-and-editing-transcripts/',
          docLabel: 'Reviewing & Editing guide',
        },
        {
          id: 'export',
          step: 4,
          shortLabel: 'Export',
          title: 'Re-segment on the fly and export clean deliverables',
          description:
            'Tune word, character, duration, and sentence boundaries using stored word-level timestamps, then export SRT, CSV, TXT, or a multi-format .zip archive.',
          docHref: '/docs/guides/export-and-resegmentation/',
          docLabel: 'Export & Re-segmentation guide',
        },
      ],
      mockFile: {
        projectName: 'Product Interviews',
        folderPath: ['Q4 Research', 'Customer Calls'],
        fileName: 'interview-04.m4a',
        fileStem: 'interview-04',
        sizeLabel: '18.4 MB',
        durationSeconds: 18.6,
        model: 'large-v3-turbo',
      },
      initialSegments: [
        {
          id: 'seg-1',
          startSeconds: 0.4,
          endSeconds: 4.8,
          text: 'We moved our user interviews to InfiniteScribe because client audio cannot leave our network.',
          isEdited: false,
        },
        {
          id: 'seg-2',
          startSeconds: 5.1,
          endSeconds: 9.6,
          text: 'Uploading a forty-minute recording into a Project Folder takes a few seconds.',
          isEdited: false,
        },
        {
          id: 'seg-3',
          startSeconds: 10.0,
          endSeconds: 14.3,
          text: 'Clicking a Segment jumps right to the quote so we can fix product names inline.',
          isEdited: false,
        },
        {
          id: 'seg-4',
          startSeconds: 14.7,
          endSeconds: 18.6,
          text: 'Then we export SRT subtitles and plain text notes in one click.',
          isEdited: false,
        },
      ],
      upload: {
        depthBadge: 'Depth 2/3',
        folderTreeAria: 'Folder tree',
        siblingFolderTop: 'Onboarding Clips',
        siblingFolderNested: 'Raw Audio',
        folderNote: 'Nested Folders up to 3 levels deep keep recordings tidy.',
        inputModeAria: 'File input mode',
        uploadTab: 'Upload File',
        recordTab: 'Record voice',
        verifiedSuffix: 'verified with PyAV',
        readyBadge: 'Ready',
        supportedFormatsNote:
          'Supports mp3, wav, m4a, ogg, flac, aac, webm, mp4, mov, and mkv up to 500 MB.',
        micReady: 'Browser microphone ready',
        recordHintPrefix:
          'Capture audio directly inside the upload dialog and save it as a File in',
        recordHintSuffix: '.',
        modelLabel: 'Transcription Model',
        languageLabel: 'Language',
        languagesSupported: '100 supported',
        languages: [
          { code: 'en', label: 'English (en)' },
          { code: 'id', label: 'Indonesian (id)' },
          { code: 'es', label: 'Spanish (es)' },
          { code: 'ja', label: 'Japanese (ja)' },
        ],
        savedLocallyPrefix: 'Saved locally to',
        queuedBadge: 'Queued for transcription',
      },
      transcribe: {
        localFilesSuffix: 'local files only',
        hardwareBadge: 'CUDA GPU / CPU fallback',
        statusCompleted: 'completed',
        statusProcessing: 'processing',
        sseStreamLabel: 'Live Server-Sent Events stream',
        replay: 'Replay',
        progressAria: 'Transcription progress',
        savedSegmentsHeading: 'Saved Transcript Segments',
        liveEventsHeading: 'Live file_status SSE events',
        segmentsSavedSuffix: 'Segments saved',
        percentTranscribedSuffix: '% transcribed',
        milestones: [
          {
            threshold: 0,
            status: 'queued',
            percent: 0,
            note: 'Enqueued on local TranscriptionWorker',
          },
          {
            threshold: 25,
            status: 'processing',
            percent: 25,
            note: 'Loaded faster-whisper from local cache',
          },
          {
            threshold: 65,
            status: 'processing',
            percent: 65,
            note: 'Generating word-level timestamps',
          },
          {
            threshold: 100,
            status: 'completed',
            percent: 100,
            note: 'Transcript and Segments saved to SQLite',
          },
        ],
      },
      review: {
        pauseAria: 'Pause audio preview',
        playAria: 'Play audio preview',
        timelineAria: 'Audio timeline scrubber',
        timelineValueTemplate: '{current} of {total}',
        speedAriaTemplate: 'Playback speed {speed}×. Click to change.',
        heading: 'Interactive Transcript',
        subheading: 'Click a timestamp to seek, or edit any Segment',
        seekAriaTemplate: 'Seek to Segment starting at {time}',
        editTextareaAria: 'Edit Segment text',
        shortcutHint: 'Ctrl+Enter to save, Esc to cancel',
        cancel: 'Cancel',
        save: 'Save',
        editedBadge: 'Edited',
        editAriaTemplate: 'Edit Segment {time}',
      },
      export: {
        formatsLabel: 'Export formats',
        zipHint: 'Select multiple formats to bundle as a .zip archive.',
        rulesLabel: 'Re-segmentation rules',
        maxWordsLabel: 'Max words per passage',
        maxDurationLabel: 'Max duration',
        maxCharsLabel: 'Max characters',
        sentenceAwareLabel: 'Sentence-aware',
        onLabel: 'On',
        offLabel: 'Off',
        passagesSuffix: 'passages',
        editedCountTemplate: '{count} edited',
      },
    },
    showcase: {
      heading: 'Everything below works with the network unplugged.',
      body: 'InfiniteScribe is free and open source under the AGPL-3.0-only license. It runs in your browser and on your own machine, from the first upload to the last exported subtitle.',
      offline: {
        title: 'Transcription that never leaves your machine',
        paragraphs: [
          'InfiniteScribe transcribes with faster-whisper on your own hardware. Pick any of six Transcription Models, from tiny for a quick check to large-v3-turbo for near-best accuracy at speed.',
          'It uses your NVIDIA GPU through CUDA when one is available and switches to the CPU on its own when it is not, or when the GPU runs out of memory.',
        ],
        figureLabel: 'The six local Transcription Models',
        facts: [
          { label: 'Transcription Models', value: '6 local' },
          { label: 'Languages', value: '100 supported' },
          { label: 'Cost', value: 'Free' },
        ],
        docLabel: 'Compare Transcription Models',
        tableHeaderModel: 'Transcription Model',
        tableHeaderParams: 'Parameters',
        modelTradeoffs: {
          tiny: 'Fastest, for quick checks',
          base: 'Light, a little sharper',
          small: 'Balanced for everyday use',
          medium: 'More accurate, more memory',
          'large-v3': 'Most accurate, best on a GPU',
          'large-v3-turbo': 'Close to large-v3, much faster',
        },
        processingUnitLabel: 'Processing Unit',
        processingUnitValue: 'CUDA GPU',
        processingUnitFallback: 'Falls back to CPU automatically',
        languagesLabel: 'Languages',
        languagesValue: '100 languages',
        languagesDetail:
          'English, Indonesian, Spanish, Japanese, Arabic & more',
        privacyLabel: 'Audio sent to the cloud',
        privacyValue: 'None, ever',
        privacyDetail: 'Models load from your local cache',
      },
      organize: {
        title: 'Recordings filed where you expect to find them',
        paragraphs: [
          'Organize audio and video Files into Projects, then nest Folders up to three levels deep, like a client, a season, and its raw takes.',
          'Search a Project by File name, and drag a File onto another Folder or use the move dialog when the structure changes.',
        ],
        figureLabel: 'A Project with nested Folders and Files',
        facts: [
          { label: 'Folder depth', value: 'Up to 3 levels' },
          { label: 'File size', value: 'Up to 500 MB' },
          { label: 'Media formats', value: '6 audio, 4 video' },
        ],
        docLabel: 'Learn about Projects and Folders',
        projectName: 'Product Interviews',
        contentsAriaTemplate: '{project} contents',
        searchLabel: 'Search Files in this Project',
        searchPlaceholder: 'Search Files',
        levelPrefix: 'Level',
        levelMaxSuffix: 'of 3',
        defaultHint:
          'In InfiniteScribe, drag a File onto any Folder or use the move dialog. Files can be up to 500 MB.',
        noMatchesTemplate: 'No Files match “{query}”. Try another name.',
        oneMatchTemplate: '{count} File matches “{query}”.',
        manyMatchesTemplate: '{count} Files match “{query}”.',
        nodes: [
          { kind: 'folder', name: 'Q4 Research', depth: 1 },
          { kind: 'folder', name: 'Customer Calls', depth: 2 },
          {
            kind: 'file',
            name: 'interview-04.m4a',
            depth: 3,
            size: '18.4 MB',
            media: 'audio',
          },
          {
            kind: 'file',
            name: 'interview-05.m4a',
            depth: 3,
            size: '22.1 MB',
            media: 'audio',
          },
          { kind: 'folder', name: 'Raw Audio', depth: 3 },
          {
            kind: 'file',
            name: 'interview-04-backup.wav',
            depth: 4,
            size: '312 MB',
            media: 'audio',
          },
          {
            kind: 'file',
            name: 'onboarding-walkthrough.mp4',
            depth: 2,
            size: '486 MB',
            media: 'video',
          },
          {
            kind: 'file',
            name: 'kickoff-notes.mp3',
            depth: 1,
            size: '9.7 MB',
            media: 'audio',
          },
        ],
      },
      review: {
        title: 'Listen, jump to the quote, fix the wording',
        paragraphs: [
          'The Transcript plays back in sync with the recording, and the Segment you are hearing stays highlighted. Click a Segment’s timestamp to jump straight to it.',
          'Slow down to 0.5× for a fast talker, then correct names and terms inline. Edited Segments are marked so you know what changed.',
        ],
        figureLabel: 'Synchronized playback beside an editable Transcript',
        facts: [
          { label: 'Playback speed', value: '0.5× to 2×' },
          { label: 'Seek', value: 'Click any Segment' },
          { label: 'Edits', value: 'Inline, per Segment' },
        ],
        docLabel: 'Review and edit a Transcript',
        playAria: 'Play',
        pauseAria: 'Pause',
        speedLabel: 'Playback speed',
        playFromAriaTemplate: 'Play from {time}',
        segmentTextAria: 'Segment text',
        save: 'Save',
        cancel: 'Cancel',
        shortcutHint: 'Ctrl+Enter saves, Esc cancels',
        editedBadge: 'Edited',
        editAriaTemplate: 'Edit Segment at {time}',
        segments: [
          {
            id: 'r1',
            start: 0.4,
            end: 4.8,
            text: 'Client audio cannot leave our network, so we run everything locally.',
            isEdited: false,
          },
          {
            id: 'r2',
            start: 5.1,
            end: 9.6,
            text: 'The new pricing page tested better with the agency group.',
            isEdited: true,
          },
          {
            id: 'r3',
            start: 10.0,
            end: 14.3,
            text: 'We should ship the export templates before the March release.',
            isEdited: false,
          },
          {
            id: 'r4',
            start: 14.7,
            end: 18.6,
            text: 'Send me the subtitles once the names are fixed.',
            isEdited: false,
          },
        ],
      },
    },
    exportDemo: {
      heading: 'Re-segment a Transcript without transcribing it again',
      body: 'InfiniteScribe keeps a timestamp for every word, so export can regroup them into new passages on the spot. Drag the limits below. The output is what InfiniteScribe would write for this 18-second clip.',
      fileStem: 'interview-04',
      controls: {
        maxWords: 'Words per passage',
        maxDuration: 'Seconds per passage',
        maxChars: 'Characters per passage',
        durationUnit: ' s',
      },
      sentenceAwareLabel: 'Split at sentence ends',
      resetLabel: 'Reset to defaults',
      timelineHeading: 'Passages on the timeline',
      passagesCountTemplate: '{passages} passages from {words} words',
      passagesAria: 'Passages',
      timeJoiner: 'to',
      charactersSuffix: 'characters',
      exportFormatAria: 'Export format',
      noSplits: 'No splits',
      oneSplitTemplate: '{count} split',
      manySplitsTemplate: '{count} splits',
      breakReasons: {
        sentence: 'Sentence end',
        words: 'Word limit',
        duration: 'Time limit',
        chars: 'Character limit',
        end: 'End of Transcript',
      },
      sampleWords: ENGLISH_SAMPLE_WORDS,
    },
    quickstart: {
      heading: 'Run Locally in Minutes',
      body: 'Run InfiniteScribe on your own machine with a single command — embedded SQLite, built-in PyAV probing, and in-app Transcription Model downloads. No accounts, telemetry, or cloud uploads.',
      badgesAria: 'Supported languages and license',
      badges: [
        {
          id: 'lang-100',
          kind: 'language',
          label: 'Languages',
          code: '100',
          detail:
            '100 supported transcription languages via faster-whisper (including English, Indonesian, Spanish, Japanese, and Arabic)',
        },
        {
          id: 'license-agpl',
          kind: 'license',
          label: 'Open Source',
          code: 'AGPL-3.0',
          detail: 'Copyleft AGPL-3.0-only License',
        },
      ],
      steps: [
        {
          id: 'backend',
          stepNumber: '01',
          title: 'Launch InfiniteScribe with one command',
          description:
            'Start the server, initialize the embedded SQLite database automatically, and open the web interface in your browser.',
          command: LAUNCH_COMMAND,
          note: 'Requires uv (or Python 3.12). No PostgreSQL, Node.js, or separate ffmpeg install needed — media probing uses built-in PyAV.',
        },
        {
          id: 'model',
          stepNumber: '02',
          title: 'Download a Transcription Model in-app',
          description:
            'Open Settings in the web interface and click Download on any faster-whisper model. Once cached, transcription stays completely offline.',
          command: 'http://127.0.0.1:8000/settings',
          note: 'Supports tiny, base, small, medium, large-v3, and large-v3-turbo with live SSE progress and CUDA or CPU execution.',
        },
        {
          id: 'frontend',
          stepNumber: '03',
          title: 'Optional: run in a single Docker container',
          description:
            'Prefer containers? Clone the repo and start the bundled SPA + FastAPI container with persistent SQLite storage in /data.',
          command: `git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe
docker compose up -d --build`,
          note: 'Listens on http://localhost:8000 with a built-in /health check.',
        },
      ],
      copyLabel: 'Copy',
      copiedLabel: 'Copied',
      copyAriaTemplate: 'Copy commands for step {step}',
      copiedLiveMessage: 'Command copied to clipboard.',
      footerPromptPrefix: 'Need custom',
      footerPromptSuffix:
        'paths, Docker options, CUDA setup, or contributor dev docs?',
      footerLinkLabel: 'Read Quick Installation & Advanced Configuration',
    },
    faq: {
      heading: 'Frequently asked questions',
      body: 'Straight answers on offline privacy, local Transcription Models, hardware support, and Transcript exports.',
      docsLinkLabel: 'Browse the full documentation',
      items: [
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
          question:
            'What Transcript export formats does InfiniteScribe support?',
          answer:
            'You can export any completed Transcript as SRT, CSV, or TXT, or select multiple formats at once to download a single .zip archive. Because InfiniteScribe stores word-level timestamps for every Segment, you can adjust max_words, max_duration, max_chars, and sentence_aware rules on the fly without re-transcribing the File.',
        },
      ],
    },
    closingCta: {
      heading: 'Keep every recording on your own machine',
      body: 'Follow the installation guide to launch InfiniteScribe locally, cache a Transcription Model, and start transcribing offline in minutes.',
      primaryCta: 'Get Started',
      secondaryCta: 'View on GitHub',
    },
  },
  id: {
    seo: {
      title:
        'InfiniteScribe | Transkripsi offline tanpa batas, langsung di perangkat kamu',
      description:
        'Transkripsi audio dan video offline yang dijalankan sendiri menggunakan faster-whisper di perangkat kamu.',
      webSiteName: 'InfiniteScribe',
      howToName: 'Jalankan InfiniteScribe secara lokal',
      howToDescription: `Jalankan InfiniteScribe secara lokal dengan ${LAUNCH_COMMAND}, SQLite tertanam, pemeriksaan media PyAV bawaan, dan unduhan Model Transkripsi faster-whisper langsung di dalam aplikasi.`,
      featureList: [
        'Transkripsi audio dan video offline menggunakan faster-whisper',
        'Proyek dan Folder bertingkat hingga 3 tingkat kedalaman',
        'Penanda waktu tingkat kata dengan pengeditan Segmen langsung dan loncatan audio',
        'Segmentasi ulang dan ekspor ke SRT, CSV, TXT, atau arsip .zip',
        'Akselerasi GPU CUDA dengan perpindahan otomatis ke CPU',
        'Progres transkripsi langsung melalui Server-Sent Events (SSE)',
      ],
      homeLabel: 'Beranda',
      docsLabel: 'Dokumentasi',
    },
    layout: {
      skipToContent: 'Lompat ke konten utama',
      primaryNavAria: 'Navigasi utama',
      docsNav: 'Dokumentasi',
      githubNav: 'GitHub',
      footerTagline:
        'InfiniteScribe — transkripsi audio dan video lokal sumber terbuka.',
      footerDocs: 'Dokumentasi',
      footerGithub: 'GitHub',
      languageSwitcherAria: 'Bahasa Tampilan',
      themeToggleToLight: 'Beralih ke tema terang',
      themeToggleToDark: 'Beralih ke tema gelap',
    },
    hero: {
      heading: 'Transkripsi offline tanpa batas, langsung di perangkat kamu',
      body: 'InfiniteScribe adalah aplikasi web lokal untuk merapikan File audio dan video ke dalam Proyek dan Folder, mentranskripsinya secara offline dengan Model Transkripsi faster-whisper, mengedit Segmen berpenanda waktu, dan mengekspor Transkrip bersih ke SRT, CSV, atau TXT.',
      primaryCta: 'Mulai Sekarang',
      secondaryCta: 'Lihat di GitHub',
      stats: {
        privacyLabel: 'Privasi',
        privacyValue: '100% lokal',
        languagesLabel: 'Bahasa',
        languagesValue: '100 bahasa',
        licenseLabel: 'Lisensi',
        licenseValue: 'Sumber terbuka AGPL-3.0',
      },
      preview: {
        figureAria:
          'Pratinjau studio transkripsi lokal InfiniteScribe yang menampilkan gelombang audio dan Segmen berpenanda waktu',
        hardwareFallback: 'CUDA / cadangan CPU',
        projectName: 'Riset Lapangan',
        fileName: 'wawancara-04.wav',
        localOnly: 'Hanya lokal',
        activeSegment: 'Segmen Aktif',
        srtFileName: 'wawancara-04.srt',
        srtSnippet:
          '2\n00:00:04,600 --> 00:00:10,200\nKlik Segmen mana pun untuk melompat...',
        segments: [
          {
            id: 'seg-1',
            range: '00:00.0 – 00:04.6',
            text: 'Setiap rekaman tetap berada di perangkat ini selama faster-whisper memproses secara lokal.',
            active: false,
          },
          {
            id: 'seg-2',
            range: '00:04.6 – 00:10.2',
            text: 'Klik Segmen mana pun untuk melompat ke penanda waktu itu dan memperbaiki teks langsung.',
            active: true,
          },
          {
            id: 'seg-3',
            range: '00:10.2 – 00:15.4',
            text: 'Ekspor Transkrip yang sudah selesai ke SRT, CSV, atau TXT dengan ritme teks pilihan kamu.',
            active: false,
          },
        ],
      },
    },
    walkthrough: {
      sectionHeading: 'Tur produk',
      windowOfflineBadge: 'Offline di perangkat kamu',
      stages: [
        {
          id: 'upload',
          step: 1,
          shortLabel: 'Unggah',
          title: 'Unggah File ke dalam Proyek dan Folder',
          description:
            'Tarik File audio atau video atau rekam langsung di peramban, pilih Model Transkripsi dan Bahasa Transkripsi lokal, lalu rapikan hingga 3 tingkat kedalaman Folder.',
          docHref: '/id/docs/guides/projects-and-folders/',
          docLabel: 'Panduan Proyek & Folder',
        },
        {
          id: 'transcribe',
          step: 2,
          shortLabel: 'Transkripsi',
          title: 'Pantau proses transkripsi offline secara real-time',
          description:
            'InfiniteScribe menjalankan faster-whisper secara lokal di GPU CUDA atau CPU tanpa unggahan keluar, sambil mengirim status dan progres langsung melalui Server-Sent Events hingga Transkrip tersimpan.',
          docHref: '/id/docs/guides/transcription-models-and-languages/',
          docLabel: 'Panduan Model Transkripsi',
        },
        {
          id: 'review',
          step: 3,
          shortLabel: 'Tinjau & edit',
          title: 'Lompat ke pemutaran tersinkron dan edit Segmen langsung',
          description:
            'Klik Segmen mana pun untuk mengarahkan pemutar audio tepat ke penanda waktunya, atur kecepatan putar dari 0,5× hingga 2×, dan perbaiki kata langsung tanpa meninggalkan Transkrip.',
          docHref: '/id/docs/guides/reviewing-and-editing-transcripts/',
          docLabel: 'Panduan Meninjau & Mengedit',
        },
        {
          id: 'export',
          step: 4,
          shortLabel: 'Ekspor',
          title: 'Segmentasi ulang kapan saja dan ekspor hasil yang rapi',
          description:
            'Sesuaikan batas kata, karakter, durasi, dan kalimat menggunakan penanda waktu tingkat kata yang tersimpan, lalu ekspor ke SRT, CSV, TXT, atau arsip .zip multi-format.',
          docHref: '/id/docs/guides/export-and-resegmentation/',
          docLabel: 'Panduan Ekspor & Segmentasi Ulang',
        },
      ],
      mockFile: {
        projectName: 'Wawancara Produk',
        folderPath: ['Riset Q4', 'Panggilan Pelanggan'],
        fileName: 'wawancara-04.m4a',
        fileStem: 'wawancara-04',
        sizeLabel: '18,4 MB',
        durationSeconds: 18.6,
        model: 'large-v3-turbo',
      },
      initialSegments: [
        {
          id: 'seg-1',
          startSeconds: 0.4,
          endSeconds: 4.8,
          text: 'Kami memindahkan wawancara pengguna ke InfiniteScribe karena audio klien tidak boleh keluar dari jaringan.',
          isEdited: false,
        },
        {
          id: 'seg-2',
          startSeconds: 5.1,
          endSeconds: 9.6,
          text: 'Mengunggah rekaman empat puluh menit ke dalam Folder Proyek hanya butuh beberapa detik.',
          isEdited: false,
        },
        {
          id: 'seg-3',
          startSeconds: 10.0,
          endSeconds: 14.3,
          text: 'Mengklik Segmen langsung melompat ke kutipan sehingga kami bisa memperbaiki nama produk di tempat.',
          isEdited: false,
        },
        {
          id: 'seg-4',
          startSeconds: 14.7,
          endSeconds: 18.6,
          text: 'Lalu kami ekspor takarir SRT dan catatan teks biasa hanya dalam satu klik.',
          isEdited: false,
        },
      ],
      upload: {
        depthBadge: 'Tingkat 2/3',
        folderTreeAria: 'Struktur Folder',
        siblingFolderTop: 'Klip Orientasi',
        siblingFolderNested: 'Audio Mentah',
        folderNote:
          'Folder bertingkat hingga 3 level membantu rekaman tetap tertata.',
        inputModeAria: 'Mode input File',
        uploadTab: 'Unggah File',
        recordTab: 'Rekam suara',
        verifiedSuffix: 'diverifikasi dengan PyAV',
        readyBadge: 'Siap',
        supportedFormatsNote:
          'Mendukung mp3, wav, m4a, ogg, flac, aac, webm, mp4, mov, dan mkv hingga 500 MB.',
        micReady: 'Mikrofon peramban siap',
        recordHintPrefix:
          'Rekam audio langsung di dialog unggah dan simpan sebagai File di',
        recordHintSuffix: '.',
        modelLabel: 'Model Transkripsi',
        languageLabel: 'Bahasa Transkripsi',
        languagesSupported: '100 didukung',
        languages: [
          { code: 'id', label: 'Indonesia (id)' },
          { code: 'en', label: 'Inggris (en)' },
          { code: 'es', label: 'Spanyol (es)' },
          { code: 'ja', label: 'Jepang (ja)' },
        ],
        savedLocallyPrefix: 'Disimpan lokal di',
        queuedBadge: 'Masuk antrean transkripsi',
      },
      transcribe: {
        localFilesSuffix: 'hanya file lokal',
        hardwareBadge: 'GPU CUDA / cadangan CPU',
        statusCompleted: 'selesai',
        statusProcessing: 'memproses',
        sseStreamLabel: 'Aliran Server-Sent Events langsung',
        replay: 'Putar ulang',
        progressAria: 'Progres transkripsi',
        savedSegmentsHeading: 'Segmen Transkrip Tersimpan',
        liveEventsHeading: 'Kejadian SSE file_status langsung',
        segmentsSavedSuffix: 'Segmen tersimpan',
        percentTranscribedSuffix: '% ditranskripsi',
        milestones: [
          {
            threshold: 0,
            status: 'antrean',
            percent: 0,
            note: 'Masuk ke antrean TranscriptionWorker lokal',
          },
          {
            threshold: 25,
            status: 'proses',
            percent: 25,
            note: 'Memuat faster-whisper dari cache lokal',
          },
          {
            threshold: 65,
            status: 'proses',
            percent: 65,
            note: 'Membuat penanda waktu tingkat kata',
          },
          {
            threshold: 100,
            status: 'selesai',
            percent: 100,
            note: 'Transkrip dan Segmen disimpan ke SQLite',
          },
        ],
      },
      review: {
        pauseAria: 'Jeda pratinjau audio',
        playAria: 'Putar pratinjau audio',
        timelineAria: 'Penggeser lini masa audio',
        timelineValueTemplate: '{current} dari {total}',
        speedAriaTemplate: 'Kecepatan putar {speed}×. Klik untuk mengubah.',
        heading: 'Transkrip Interaktif',
        subheading: 'Klik penanda waktu untuk melompat, atau edit Segmen',
        seekAriaTemplate: 'Lompat ke Segmen mulai {time}',
        editTextareaAria: 'Edit teks Segmen',
        shortcutHint: 'Ctrl+Enter untuk simpan, Esc untuk batal',
        cancel: 'Batal',
        save: 'Simpan',
        editedBadge: 'Diedit',
        editAriaTemplate: 'Edit Segmen {time}',
      },
      export: {
        formatsLabel: 'Format ekspor',
        zipHint:
          'Pilih lebih dari satu format untuk mengunduh sebagai arsip .zip.',
        rulesLabel: 'Aturan segmentasi ulang',
        maxWordsLabel: 'Maks. kata per bagian',
        maxDurationLabel: 'Durasi maks.',
        maxCharsLabel: 'Maks. karakter',
        sentenceAwareLabel: 'Ikuti akhir kalimat',
        onLabel: 'Aktif',
        offLabel: 'Mati',
        passagesSuffix: 'bagian',
        editedCountTemplate: '{count} diedit',
      },
    },
    showcase: {
      heading: 'Semua fitur di bawah tetap berjalan tanpa koneksi internet.',
      body: 'InfiniteScribe gratis dan sumber terbuka di bawah lisensi AGPL-3.0-only. Berjalan di peramban dan perangkat kamu sendiri, sejak unggahan pertama hingga ekspor terakhir.',
      offline: {
        title: 'Transkripsi yang tidak pernah keluar dari perangkat kamu',
        paragraphs: [
          'InfiniteScribe mentranskripsi dengan faster-whisper di perangkat keras kamu sendiri. Pilih salah satu dari enam Model Transkripsi, mulai dari tiny untuk pengecekan cepat hingga large-v3-turbo untuk akurasi tinggi dengan kecepatan optimal.',
          'Aplikasi otomatis memakai GPU NVIDIA melalui CUDA bila tersedia, lalu berpindah ke CPU dengan sendirinya jika tidak ada GPU atau saat memori GPU penuh.',
        ],
        figureLabel: 'Enam Model Transkripsi lokal',
        facts: [
          { label: 'Model Transkripsi', value: '6 lokal' },
          { label: 'Bahasa Transkripsi', value: '100 didukung' },
          { label: 'Biaya', value: 'Gratis' },
        ],
        docLabel: 'Bandingkan Model Transkripsi',
        tableHeaderModel: 'Model Transkripsi',
        tableHeaderParams: 'Parameter',
        modelTradeoffs: {
          tiny: 'Tercepat, untuk cek singkat',
          base: 'Ringan, sedikit lebih tajam',
          small: 'Seimbang untuk pemakaian harian',
          medium: 'Lebih akurat, memori lebih besar',
          'large-v3': 'Paling akurat, optimal di GPU',
          'large-v3-turbo': 'Mendekati large-v3, jauh lebih cepat',
        },
        processingUnitLabel: 'Unit Pemrosesan',
        processingUnitValue: 'GPU CUDA',
        processingUnitFallback: 'Otomatis beralih ke CPU',
        languagesLabel: 'Bahasa Transkripsi',
        languagesValue: '100 bahasa',
        languagesDetail: 'Inggris, Indonesia, Spanyol, Jepang, Arab & lainnya',
        privacyLabel: 'Audio dikirim ke cloud',
        privacyValue: 'Tidak pernah',
        privacyDetail: 'Model Transkripsi dimuat dari cache lokal kamu',
      },
      organize: {
        title: 'Rekaman tersimpan rapi di tempat yang mudah kamu temukan',
        paragraphs: [
          'Susun File audio dan video ke dalam Proyek, lalu buat Folder bertingkat hingga tiga level — misalnya per klien, musim, dan rekaman mentahnya.',
          'Cari File di dalam Proyek berdasarkan nama, lalu seret File ke Folder lain atau gunakan dialog pindah saat struktur berubah.',
        ],
        figureLabel: 'Proyek dengan Folder bertingkat dan File',
        facts: [
          { label: 'Kedalaman Folder', value: 'Hingga 3 level' },
          { label: 'Ukuran File', value: 'Hingga 500 MB' },
          { label: 'Format media', value: '6 audio, 4 video' },
        ],
        docLabel: 'Pelajari Proyek dan Folder',
        projectName: 'Wawancara Produk',
        contentsAriaTemplate: 'Isi {project}',
        searchLabel: 'Cari File di Proyek ini',
        searchPlaceholder: 'Cari File',
        levelPrefix: 'Level',
        levelMaxSuffix: 'dari 3',
        defaultHint:
          'Di InfiniteScribe, seret File ke Folder mana pun atau gunakan dialog pindah. Ukuran File hingga 500 MB.',
        noMatchesTemplate:
          'Tidak ada File yang cocok dengan “{query}”. Coba nama lain.',
        oneMatchTemplate: '{count} File cocok dengan “{query}”.',
        manyMatchesTemplate: '{count} File cocok dengan “{query}”.',
        nodes: [
          { kind: 'folder', name: 'Riset Q4', depth: 1 },
          { kind: 'folder', name: 'Panggilan Pelanggan', depth: 2 },
          {
            kind: 'file',
            name: 'wawancara-04.m4a',
            depth: 3,
            size: '18,4 MB',
            media: 'audio',
          },
          {
            kind: 'file',
            name: 'wawancara-05.m4a',
            depth: 3,
            size: '22,1 MB',
            media: 'audio',
          },
          { kind: 'folder', name: 'Audio Mentah', depth: 3 },
          {
            kind: 'file',
            name: 'wawancara-04-cadangan.wav',
            depth: 4,
            size: '312 MB',
            media: 'audio',
          },
          {
            kind: 'file',
            name: 'panduan-pengguna.mp4',
            depth: 2,
            size: '486 MB',
            media: 'video',
          },
          {
            kind: 'file',
            name: 'catatan-kickoff.mp3',
            depth: 1,
            size: '9,7 MB',
            media: 'audio',
          },
        ],
      },
      review: {
        title: 'Dengarkan, lompat ke kutipan, perbaiki kata',
        paragraphs: [
          'Transkrip diputar serempak dengan rekaman, dan Segmen yang sedang terdengar tetap disorot. Klik penanda waktu Segmen untuk langsung melompat ke sana.',
          'Perlambat hingga 0,5× untuk pembicara cepat, lalu koreksi nama dan istilah langsung. Segmen yang sudah diedit ditandai agar kamu tahu apa yang berubah.',
        ],
        figureLabel:
          'Pemutaran tersinkron di samping Transkrip yang dapat diedit',
        facts: [
          { label: 'Kecepatan putar', value: '0,5× hingga 2×' },
          { label: 'Lompat waktu', value: 'Klik Segmen mana pun' },
          { label: 'Pengeditan', value: 'Langsung, per Segmen' },
        ],
        docLabel: 'Tinjau dan edit Transkrip',
        playAria: 'Putar',
        pauseAria: 'Jeda',
        speedLabel: 'Kecepatan putar',
        playFromAriaTemplate: 'Putar mulai {time}',
        segmentTextAria: 'Teks Segmen',
        save: 'Simpan',
        cancel: 'Batal',
        shortcutHint: 'Ctrl+Enter simpan, Esc batal',
        editedBadge: 'Diedit',
        editAriaTemplate: 'Edit Segmen pada {time}',
        segments: [
          {
            id: 'r1',
            start: 0.4,
            end: 4.8,
            text: 'Audio klien tidak boleh keluar dari jaringan kami, jadi semuanya berjalan lokal.',
            isEdited: false,
          },
          {
            id: 'r2',
            start: 5.1,
            end: 9.6,
            text: 'Halaman harga baru terasa lebih jelas saat diuji bersama tim agensi.',
            isEdited: true,
          },
          {
            id: 'r3',
            start: 10.0,
            end: 14.3,
            text: 'Sebaiknya kita rilis templat ekspor sebelum pembaruan bulan Maret.',
            isEdited: false,
          },
          {
            id: 'r4',
            start: 14.7,
            end: 18.6,
            text: 'Kirimkan file SRT begitu semua ejaan nama sudah diperbaiki.',
            isEdited: false,
          },
        ],
      },
    },
    exportDemo: {
      heading: 'Segmentasi ulang Transkrip tanpa perlu mentranskripsi ulang',
      body: 'InfiniteScribe menyimpan penanda waktu untuk setiap kata, sehingga ekspor dapat mengelompokkannya ulang ke bagian baru secara instan. Geser batas di bawah ini untuk melihat hasil yang dibuat untuk klip 18 detik ini.',
      fileStem: 'wawancara-04',
      controls: {
        maxWords: 'Kata per bagian',
        maxDuration: 'Detik per bagian',
        maxChars: 'Karakter per bagian',
        durationUnit: ' dtk',
      },
      sentenceAwareLabel: 'Pisah di akhir kalimat',
      resetLabel: 'Kembalikan ke bawaan',
      timelineHeading: 'Bagian di lini masa',
      passagesCountTemplate: '{passages} bagian dari {words} kata',
      passagesAria: 'Bagian',
      timeJoiner: 'hingga',
      charactersSuffix: 'karakter',
      exportFormatAria: 'Format ekspor',
      noSplits: 'Tanpa pisahan',
      oneSplitTemplate: '{count} pisahan',
      manySplitsTemplate: '{count} pisahan',
      breakReasons: {
        sentence: 'Akhir kalimat',
        words: 'Batas kata',
        duration: 'Batas waktu',
        chars: 'Batas karakter',
        end: 'Akhir Transkrip',
      },
      sampleWords: INDONESIAN_SAMPLE_WORDS,
    },
    quickstart: {
      heading: 'Jalankan Secara Lokal dalam Hitungan Menit',
      body: 'Jalankan InfiniteScribe di perangkat kamu dengan satu perintah — SQLite tertanam, pemeriksaan PyAV bawaan, dan unduhan Model Transkripsi langsung di aplikasi. Tanpa akun, telemetri, atau unggahan ke cloud.',
      badgesAria: 'Bahasa Transkripsi yang didukung dan lisensi',
      badges: [
        {
          id: 'lang-100',
          kind: 'language',
          label: 'Bahasa',
          code: '100',
          detail:
            '100 Bahasa Transkripsi yang didukung melalui faster-whisper (termasuk Inggris, Indonesia, Spanyol, Jepang, dan Arab)',
        },
        {
          id: 'license-agpl',
          kind: 'license',
          label: 'Sumber Terbuka',
          code: 'AGPL-3.0',
          detail: 'Lisensi copyleft AGPL-3.0-only',
        },
      ],
      steps: [
        {
          id: 'backend',
          stepNumber: '01',
          title: 'Jalankan InfiniteScribe dengan satu perintah',
          description:
            'Nyalakan server, siapkan database SQLite tertanam secara otomatis, lalu buka antarmuka web di peramban kamu.',
          command: LAUNCH_COMMAND,
          note: 'Membutuhkan uv (atau Python 3.12). Tidak perlu PostgreSQL, Node.js, atau instalasi ffmpeg terpisah — pemeriksaan media memakai PyAV bawaan.',
        },
        {
          id: 'model',
          stepNumber: '02',
          title: 'Unduh Model Transkripsi di dalam aplikasi',
          description:
            'Buka Pengaturan di antarmuka web lalu klik Unduh pada Model Transkripsi faster-whisper mana pun. Setelah tersimpan di cache, transkripsi berjalan sepenuhnya offline.',
          command: 'http://127.0.0.1:8000/settings',
          note: 'Mendukung tiny, base, small, medium, large-v3, dan large-v3-turbo dengan progres SSE langsung di CUDA atau CPU.',
        },
        {
          id: 'frontend',
          stepNumber: '03',
          title: 'Opsional: jalankan dalam satu kontainer Docker',
          description:
            'Lebih suka kontainer? Klon repositori ini lalu jalankan kontainer SPA + FastAPI dengan penyimpanan SQLite persisten di /data.',
          command: `git clone https://github.com/nurmuhamadas/infinitescribe.git
cd infinitescribe
docker compose up -d --build`,
          note: 'Aktif di http://localhost:8000 dengan pemeriksaan /health bawaan.',
        },
      ],
      copyLabel: 'Salin',
      copiedLabel: 'Tersalin',
      copyAriaTemplate: 'Salin perintah untuk langkah {step}',
      copiedLiveMessage: 'Perintah disalin ke papan klip.',
      footerPromptPrefix: 'Butuh jalur',
      footerPromptSuffix:
        'kustom, opsi Docker, pengaturan CUDA, atau panduan kontributor?',
      footerLinkLabel: 'Baca Instalasi Cepat & Konfigurasi Lanjutan',
    },
    faq: {
      heading: 'Pertanyaan yang sering diajukan',
      body: 'Jawaban singkat seputar privasi offline, Model Transkripsi lokal, dukungan perangkat keras, dan ekspor Transkrip.',
      docsLinkLabel: 'Jelajahi dokumentasi lengkap',
      items: [
        {
          id: 'offline-privacy',
          question:
            'Apakah InfiniteScribe bekerja sepenuhnya offline tanpa mengunggah rekaman?',
          answer:
            'Ya. InfiniteScribe berjalan sepenuhnya di perangkat kamu sendiri dengan SQLite tertanam, backend FastAPI lokal, dan faster-whisper. Setelah kamu mengunduh Model Transkripsi di Pengaturan, File audio dan video, Model Transkripsi, serta Transkrip tetap tersimpan di penyimpanan lokal tanpa akun, telemetri, atau unggahan ke cloud.',
        },
        {
          id: 'open-source-license',
          question: 'Apakah InfiniteScribe gratis dan sumber terbuka?',
          answer:
            'Ya. InfiniteScribe gratis untuk dijalankan sendiri dan dirilis di bawah lisensi GNU Affero General Public License v3.0 (AGPL-3.0-only) tanpa batas pemakaian, biaya per menit, atau paket berbayar. Kamu bisa memeriksa, mengubah, dan menjalankan seluruh kode sumber dari repositori GitHub.',
        },
        {
          id: 'models-and-languages',
          question:
            'Model Transkripsi dan bahasa apa saja yang didukung InfiniteScribe?',
          answer:
            'InfiniteScribe mendukung enam Model Transkripsi faster-whisper lokal: tiny, base, small, medium, large-v3, dan large-v3-turbo, mencakup 100 bahasa (termasuk Inggris, Indonesia, Spanyol, Jepang, Korea, Prancis, Jerman, Portugis, Arab, dan Hindi). Saat mengunggah File, pilih Bahasa Transkripsi yang sesuai dan simpan preferensi Model Transkripsi serta Bahasa Transkripsi di Pengaturan.',
        },
        {
          id: 'hardware-gpu',
          question: 'Apakah saya perlu GPU untuk menjalankan InfiniteScribe?',
          answer:
            'Tidak. InfiniteScribe otomatis memakai GPU NVIDIA melalui CUDA bila tersedia, dan berjalan di CPU jika tidak ada GPU CUDA (termasuk di macOS). Jika Model Transkripsi kehabisan memori GPU, InfiniteScribe menangkap galat tersebut dan mencoba ulang secara otomatis di CPU dengan kuantisasi int8.',
        },
        {
          id: 'file-formats',
          question: 'Format File audio dan video apa saja yang didukung?',
          answer:
            'InfiniteScribe menerima enam format audio (MP3, WAV, M4A, OGG, FLAC, AAC) dan empat format video (WebM, MP4, MOV, MKV), yang divalidasi secara lokal dengan PyAV bawaan — tanpa perlu instalasi ffmpeg terpisah. Batas unggahan bawaan adalah 500 MB per File dan bisa diubah di konfigurasi environment backend kamu.',
        },
        {
          id: 'export-formats',
          question:
            'Format ekspor Transkrip apa saja yang didukung InfiniteScribe?',
          answer:
            'Kamu dapat mengekspor Transkrip yang sudah selesai sebagai SRT, CSV, atau TXT, atau memilih beberapa format sekaligus untuk mengunduh satu arsip .zip. Karena InfiniteScribe menyimpan penanda waktu tingkat kata untuk setiap Segmen, kamu bisa menyesuaikan aturan max_words, max_duration, max_chars, dan sentence_aware langsung tanpa mentranskripsi ulang File.',
        },
      ],
    },
    closingCta: {
      heading: 'Simpan setiap rekaman tetap di perangkat kamu',
      body: 'Ikuti panduan instalasi untuk menjalankan InfiniteScribe secara lokal, menyimpan cache Model Transkripsi, dan mulai mentranskripsi offline dalam hitungan menit.',
      primaryCta: 'Mulai Sekarang',
      secondaryCta: 'Lihat di GitHub',
    },
  },
}

export function interpolate(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replaceAll(/\{([a-zA-Z0-9_]+)\}/g, (match, key: string) =>
    Object.hasOwn(params, key) ? String(params[key]) : match,
  )
}
