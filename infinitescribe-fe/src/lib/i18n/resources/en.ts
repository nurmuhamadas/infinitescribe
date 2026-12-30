export const en = {
  meta: {
    title: 'InfiniteScribe — Local Transcription',
  },
  common: {
    appName: 'InfiniteScribe',
    backToProjects: 'Back to projects',
    openProjects: 'Open projects',
    tryAgain: 'Try again',
  },
  language: {
    label: 'Display Language',
    description:
      'Choose the language used for the interface and documentation links. This does not change Transcription Language.',
    english: 'English',
    englishDescription: 'Interface and docs in English.',
    indonesian: 'Bahasa Indonesia',
    indonesianDescription: 'Interface and docs in Bahasa Indonesia.',
    switcherAriaLabel: 'Display Language',
  },
  nav: {
    primaryAriaLabel: 'Primary',
    projects: 'Projects',
    docs: 'Docs',
    settings: 'Settings',
    switchToLightTheme: 'Switch to light theme',
    switchToDarkTheme: 'Switch to dark theme',
  },
  health: {
    checking: 'Checking the backend…',
    unavailable: 'Backend unavailable (HTTP {{status}})',
    unreachable: 'Backend unreachable',
    connectedPrefix: 'Connected to the backend — health reports',
  },
  dashboard: {
    title: 'Overview',
    loadingLabel: 'Loading dashboard',
    error: {
      title: "Couldn't load dashboard",
      description:
        'Check that the backend is reachable, then try loading the overview again.',
    },
    metrics: {
      totalTranscribed: 'Total transcribed',
      hoursUnit: 'hrs',
      acrossCompletedFiles: 'across completed files',
      defaultDurationNote: 'Completed audio and video duration',
      completedFiles: 'Completed files',
      projects: 'Projects',
      durationUnderMinute: '< 1m',
      durationHours: '{{hours}}h',
      durationMinutes: '{{minutes}}m',
      durationHoursMinutes: '{{hours}}h {{minutes}}m',
    },
    recentFiles: {
      title: 'Recent files',
      emptyTitle: 'No files yet',
      emptyDescription:
        'Open a project to upload an audio or video recording for transcription.',
      columns: {
        file: 'File',
        project: 'Project',
        duration: 'Duration',
        uploaded: 'Uploaded',
        status: 'Status',
      },
    },
  },
  notFound: {
    title: 'Page not found',
    description: 'The page you’re looking for doesn’t exist or has been moved.',
  },
  routeError: {
    title: 'Something went wrong',
    unexpected: 'An unexpected error occurred.',
  },
  settings: {
    appearance: {
      title: 'Appearance',
      description:
        'Choose how InfiniteScribe looks on this device. Your preference saves immediately.',
      themeLabel: 'Theme',
      light: 'Light',
      lightDescription: 'Studio paper surface for bright environments.',
      dark: 'Dark',
      darkDescription: 'Low-glare ink surface for dim rooms.',
    },
  },
  files: {
    status: {
      queued: 'Queued',
      processing: 'Processing',
      completed: 'Completed',
      failed: 'Failed',
    },
  },
} as const

type DeepString<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

export type TranslationResources = DeepString<typeof en>
