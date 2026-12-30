export const en = {
  meta: {
    title: 'InfiniteScribe — Local Transcription',
  },
  common: {
    appName: 'InfiniteScribe',
    backToProjects: 'Back to projects',
    openProjects: 'Open projects',
    tryAgain: 'Try again',
    cancel: 'Cancel',
    edit: 'Edit',
    delete: 'Delete',
    rename: 'Rename',
    move: 'Move',
    retry: 'Retry',
    retrying: 'Retrying…',
    clearSearch: 'Clear search',
    actionFailed: 'Action failed',
    actionsFor: 'Actions for {{name}}',
    optional: '(optional)',
    or: 'or',
    save: 'Save',
    saving: 'Saving…',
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
  errors: {
    serverError: 'Something went wrong on our end. Try again in a moment.',
    networkError:
      'Unable to reach the server. Check your connection and try again.',
    httpStatus: 'The server answered with HTTP {{status}}.',
    unreachable: 'The server could not be reached.',
    tryAgainLater: 'Try again in a moment.',
    codes: {
      INVALID_CURSOR:
        'The page cursor is no longer valid. Reload and try again.',
      PROJECT_NOT_FOUND: 'This project could not be found.',
      FOLDER_NOT_FOUND: 'This folder could not be found.',
      PARENT_FOLDER_NOT_FOUND: 'The destination folder could not be found.',
      FOLDER_DEPTH_LIMIT:
        'Folders cannot be nested more than {{max_depth}} levels deep.',
      FOLDER_CYCLE: 'Cannot move a folder into itself or its descendants.',
      DUPLICATE_FOLDER_NAME: 'A folder with this name already exists here.',
      VALIDATION_ERROR: 'Please check the submitted details and try again.',
      FILE_NOT_FOUND: 'This file could not be found.',
      SEGMENT_NOT_FOUND: 'This segment could not be found.',
      STORED_MEDIA_NOT_FOUND: 'The stored media file could not be found.',
      FILE_TOO_LARGE:
        'File exceeds the maximum allowed size of {{max_size_bytes}} bytes.',
      MEDIA_FILENAME_REQUIRED: 'A media filename is required.',
      UNSUPPORTED_MEDIA_FORMAT: 'Unsupported media format: {{extension}}.',
      UNSUPPORTED_MEDIA_FORMAT_NO_EXT: 'Unsupported media format.',
      INCOMPATIBLE_LANGUAGE_MODEL:
        'Cantonese (yue) is only supported with Transcription Models large-v3 and large-v3-turbo.',
      MODEL_UNAVAILABLE:
        'Transcription Model "{{model_name}}" is not available locally.',
      EMPTY_UPLOADED_FILE: 'The uploaded file is empty.',
      INVALID_MEDIA_FILE:
        'The uploaded file is not a valid audio or video recording.',
      MEDIA_DURATION_UNKNOWN: 'Could not determine media duration.',
      MEDIA_DURATION_INVALID: 'Media duration must be greater than zero.',
      FILE_NOT_FAILED:
        'Only failed files can be retried (current status: {{status}}).',
      FILE_NOT_COMPLETED: 'Only completed files can be exported.',
      TRANSCRIPTION_DISK_FULL:
        'Not enough disk space to complete transcription. Free up storage space and try again.',
      TRANSCRIPTION_PERMISSION_DENIED:
        'Permission denied while accessing the File or saving the Transcript. Check folder permissions and try again.',
      TRANSCRIPTION_CUDA_OOM:
        'GPU ran out of memory while transcribing this File. Try a smaller Transcription Model or retry.',
      TRANSCRIPTION_CUDA_RUNTIME:
        'CUDA GPU runtime libraries are missing or could not be loaded. Check Settings for GPU setup instructions or run on CPU.',
      TRANSCRIPTION_MODEL_MISSING:
        'The selected Transcription Model is not available locally. Download it in Settings and try again.',
      TRANSCRIPTION_INVALID_MEDIA:
        'Could not decode this File. It may be corrupted or in an unsupported audio or video format.',
      TRANSCRIPTION_FAILED:
        'Transcription failed due to an unexpected error. Check the server logs for details.',
      TRANSCRIPTION_INTERRUPTED_BY_RESTART: 'Interrupted by server restart',
    },
  },
  validation: {
    projects: {
      nameRequired: 'Project name is required.',
      nameMaxLength: 'Project name must be {{max}} characters or fewer.',
      descriptionMaxLength: 'Description must be {{max}} characters or fewer.',
    },
    folders: {
      nameRequired: 'Folder name is required.',
      nameMaxLength: 'Folder name must be {{max}} characters or fewer.',
    },
    files: {
      fileRequired: 'Please select an audio or video file.',
      modelRequired: 'Please select an available Transcription Model.',
      unsupportedFormat:
        'Unsupported file format. Supported formats: {{formats}}.',
      tooLarge: 'File is too large. Maximum upload size is 500 MB.',
      nameRequired: 'File name is required.',
      nameMaxLength: 'File name must be {{max}} characters or fewer.',
    },
    export: {
      formatRequired: 'Select at least one format.',
      invalidNumber: 'Enter a valid number.',
      maxWordsInt: 'Max words must be a whole number.',
      maxWordsMin: 'Max words must be at least 1.',
      maxDurationPositive: 'Max duration must be greater than 0.',
      maxCharsInt: 'Max characters must be a whole number.',
      maxCharsMin: 'Max characters must be at least 1.',
    },
    segments: {
      textRequired: 'Segment text cannot be empty.',
    },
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
  projects: {
    title: 'Projects',
    description: 'Organize audio and video files for transcription.',
    createProject: 'Create project',
    loading: 'Loading projects…',
    loadingProject: 'Loading project…',
    noDescription: 'No description',
    folderCount_one: '{{formattedCount}} folder',
    folderCount_other: '{{formattedCount}} folders',
    fileCount_one: '{{formattedCount}} file',
    fileCount_other: '{{formattedCount}} files',
    loadError: 'Could not load projects',
    loadProjectError: 'Could not load project',
    notFound: {
      title: 'Project not found',
      description: 'This project doesn’t exist or may have been deleted.',
    },
    toolbar: {
      searchAriaLabel: 'Search projects',
      searchPlaceholder: 'Search projects…',
      sortBy: 'Sort by',
      sortAriaLabel: 'Sort projects',
      sortOptions: {
        name_asc: 'Name (A–Z)',
        name_desc: 'Name (Z–A)',
        created_desc: 'Newest first',
        created_asc: 'Oldest first',
      },
    },
    empty: {
      title: 'No projects yet',
      description:
        'Create your first project to organize audio and video files for transcription.',
    },
    noMatch: {
      title: 'No matching projects',
      description:
        'No projects match "{{query}}". Try a different search or clear the filter.',
    },
    pagination: {
      ariaLabel: 'Projects pagination',
      previous: 'Previous',
      next: 'Next',
    },
    dialogs: {
      createTitle: 'Create project',
      editTitle: 'Edit project',
      createDescription:
        'Give your project a name and an optional description.',
      editDescription: 'Update your project’s name and description.',
      createSubmit: 'Create project',
      editSubmit: 'Save changes',
      creating: 'Creating…',
      saving: 'Saving…',
      createErrorTitle: 'Could not create project',
      editErrorTitle: 'Could not update project',
      clientErrorFallback: 'Please check your project details and try again.',
      nameLabel: 'Name',
      namePlaceholder: 'e.g. Customer interviews',
      descriptionLabel: 'Description',
      descriptionPlaceholder: 'What recordings or transcripts belong here?',
      deleteTitle: 'Delete project',
      deleteDescription:
        'Are you sure you want to delete “{{name}}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.',
      deleting: 'Deleting…',
      deleteErrorTitle: 'Could not delete project',
      deleteErrorFallback:
        'This project could not be deleted. It may have already been removed.',
    },
  },
  folders: {
    heading: 'Folders',
    newFolder: 'New folder',
    projectRoot: 'Project root',
    treeAriaLabel: 'Folder tree',
    breadcrumbAriaLabel: 'Folder path',
    loading: 'Loading folders…',
    loadingFolder: 'Loading folder…',
    loadError: 'Could not load folders.',
    loadFolderError: 'Could not load folder',
    loadFolderErrorDescription:
      'Something went wrong while loading folders for this project.',
    backToRoot: 'Back to project root',
    expand: 'Expand {{name}}',
    collapse: 'Collapse {{name}}',
    dismissMoveError: 'Dismiss move error',
    folderCount_one: '{{formattedCount}} folder',
    folderCount_other: '{{formattedCount}} folders',
    empty: {
      title: 'No folders yet',
      inFolderTitle: 'No folders in {{name}}',
      description: 'Create a folder to organize recordings in this project.',
      inFolderDescription:
        'Create a folder to organize recordings inside this folder.',
    },
    notFound: {
      title: 'Folder not found',
      description:
        'This folder doesn’t exist in this project or may have been deleted.',
    },
    search: {
      ariaLabel: 'Search folders and files in {{name}}',
      placeholder: 'Search folders and files in {{name}}…',
      noMatchTitle: 'No matching folders or files',
      noMatchDescription: 'Nothing in {{name}} matches “{{query}}”.',
    },
    moveReasons: {
      currentFolder: 'Current folder',
      insideThisFolder: 'Inside this folder',
      currentLocation: 'Current location',
      exceedsMaxDepth: 'Exceeds {{max}}-level limit',
    },
    dialogs: {
      destinationAriaLabel: 'Destination folder',
      createTitle: 'New folder',
      createDescription:
        'Create a folder to group related recordings and transcripts.',
      creatingIn: 'Creating in',
      createSubmit: 'Create folder',
      creating: 'Creating…',
      createErrorTitle: 'Could not create folder',
      renameTitle: 'Rename folder',
      renameDescription: 'Enter a new name for this folder.',
      renameSubmit: 'Save changes',
      saving: 'Saving…',
      renameErrorTitle: 'Could not rename folder',
      nameLabel: 'Name',
      namePlaceholder: 'e.g. Season 1',
      clientErrorFallback: 'Please check the folder name and try again.',
      duplicateNameFallback:
        'A folder with this name already exists in this location.',
      deleteTitle: 'Delete folder',
      deleteDescription:
        'Are you sure you want to delete “{{name}}”? All folders and files inside it will also be permanently deleted. This action cannot be undone.',
      deleting: 'Deleting…',
      deleteErrorTitle: 'Could not delete folder',
      deleteErrorFallback:
        'This folder could not be deleted. It may have already been removed.',
      moveFolderTitle: 'Move folder',
      moveFolderDescription: 'Choose a destination for “{{name}}”.',
      moveFolderErrorTitle: 'Could not move folder',
      moveFolderErrorFallback: 'Could not move this folder. Please try again.',
      moveFileTitle: 'Move file',
      moveFileDescription: 'Choose a destination for “{{name}}”.',
      moveFileErrorTitle: 'Could not move file',
      moveFileErrorFallback: 'Could not move this file. Please try again.',
      moveSubmit: 'Move',
      moving: 'Moving…',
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
    heading: 'Files',
    uploadFile: 'Upload File',
    loading: 'Loading files…',
    loadingFile: 'Loading file',
    loadError: 'Could not load files',
    loadErrorDescription:
      'Something went wrong while loading files for this location.',
    retryFallback: 'Could not retry transcription. Please try again.',
    emptyTitle: 'No files yet',
    emptyInFolderTitle: 'No files in {{name}}',
    emptyDescription:
      'Audio and video files added to this project will appear here for transcription.',
    emptyInFolderDescription:
      'Audio and video files added to this folder will appear here for transcription.',
    status: {
      queued: 'Queued',
      processing: 'Processing',
      completed: 'Completed',
      failed: 'Failed',
    },
    columns: {
      name: 'Name',
      uploadedAt: 'Uploaded at',
      duration: 'Duration',
      language: 'Language',
      model: 'Model',
      status: 'Status',
      actions: 'Actions',
    },
    actions: {
      open: 'Open File',
      exportTranscript: 'Export Transcript',
      download: 'Download File',
      rename: 'Rename File',
      move: 'Move File',
      delete: 'Delete File',
    },
    progressAriaLabel: 'Transcription progress for {{name}}',
    language: {
      label: 'Language',
      searchPlaceholder: 'Search language or code…',
      searchAriaLabel: 'Search languages',
      empty: 'No languages found.',
      mostUsed: 'Most used',
      allLanguages: 'All languages',
      requiresModels: 'Requires {{models}}',
      modelIncompatibleError: '{{language}} requires {{models}}.',
    },
    upload: {
      title: 'Upload File',
      description:
        'Upload an audio or video recording into this project to queue it for transcription.',
      descriptionInFolder:
        'Upload an audio or video recording into {{name}} to queue it for transcription.',
      submit: 'Transcribe',
      pending: 'Uploading…',
      errorTitle: 'Upload failed',
      errorFallback:
        'Could not upload this file. Check the file and try again.',
      checkingSetup: 'Checking local transcription setup…',
      setupErrorTitle: 'Could not check transcription setup',
      setupErrorDescription:
        'Unable to verify local Transcription Model availability.',
      setupIncompleteTitle: 'Transcription setup incomplete',
      noModelsPrefix: 'No local Transcription Models are available. Open',
      noModelsSuffix: 'to download a model before transcribing.',
      modelLabel: 'Transcription Model',
      modelPlaceholder: 'No models available',
      modelUnavailable: 'Unavailable',
      fileLabel: 'Audio or video file',
      recordVoice: 'Record voice',
      removeFileAriaLabel: 'Remove selected file',
      dropPrompt: 'Drop an audio or video file here, or click to browse',
      supportedSummary: '{{formats}} · up to 500 MB',
    },
    recording: {
      requesting: 'Requesting microphone…',
      recording: 'Recording…',
      stop: 'Stop recording',
      previewAriaLabel: 'Recorded audio preview',
      rerecord: 'Re-record',
      discard: 'Discard',
      permissionDenied:
        'Microphone access was denied. Allow microphone permission in your browser settings, or upload an audio or video file instead.',
      noMicrophone:
        'No microphone was found. Connect a microphone, or upload an audio or video file instead.',
      startFailed:
        'Could not start voice recording. Please try again or upload an audio or video file instead.',
      unsupportedBrowser:
        'Voice recording is not supported in this browser. You can still upload an audio or video file below.',
      errorDuringRecording:
        'An error occurred while recording audio. Please try again or upload an audio or video file instead.',
      emptyCapture: 'No audio was captured. Please try recording again.',
    },
    rename: {
      title: 'Rename File',
      description: 'Enter a new display name for this file.',
      submit: 'Save changes',
      pending: 'Saving…',
      errorTitle: 'Could not rename file',
      errorFallback: 'Please check the file name and try again.',
      nameLabel: 'Name',
      namePlaceholder: 'e.g. interview-ep1.mp3',
    },
    delete: {
      title: 'Delete File',
      description:
        'Are you sure you want to delete “{{name}}”? The stored media file and any transcript will be permanently deleted. This action cannot be undone.',
      descriptionProcessing:
        'Are you sure you want to delete “{{name}}”? Transcription in progress will be cancelled, and the file and any transcript will be permanently deleted. This action cannot be undone.',
      deleting: 'Deleting…',
      errorTitle: 'Could not delete file',
      errorFallback:
        'This file could not be deleted. It may have already been removed.',
    },
    export: {
      title: 'Export Transcript',
      description: 'Choose formats and segmentation limits.',
      descriptionForFile:
        'Choose formats and segmentation limits for {{name}}.',
      submit: 'Export',
      pending: 'Exporting…',
      errorTitle: 'Could not export transcript',
      errorFallback: 'Could not export transcript. Please try again.',
      formatsLegend: 'Formats',
      formatsHint:
        'Select one format for a direct download, or multiple to download a .zip bundle.',
      formats: {
        txtHint: 'Plain text, one segment per line',
        csvHint: 'Spreadsheet with start, end, text',
        srtHint: 'Subtitles with timestamps',
      },
      maxWordsLabel: 'Max Words Per Segment',
      maxDurationLabel: 'Max Duration Per Segment',
      maxCharsLabel: 'Max Characters Per Segment',
      sentenceAwareLabel: 'Sentence-Aware Segmentation',
    },
    detail: {
      breadcrumbAriaLabel: 'Breadcrumb',
      projectFallback: 'Project',
      notFoundTitle: 'File not found',
      notFoundDescription: 'This file doesn’t exist or may have been deleted.',
      loadErrorTitle: 'Could not load file',
      loadErrorDescription:
        'Something went wrong while fetching this file. Please try again.',
      retryErrorTitle: 'Could not retry transcription',
      playerAriaLabel: 'Audio player for {{name}}',
      play: 'Play',
      pause: 'Pause',
      timelineAriaLabel: 'Audio timeline',
      timelineValueText: '{{current}} of {{total}}',
      playbackSpeedAriaLabel: 'Playback speed',
    },
    transcript: {
      queuedTitle: 'Queued for transcription',
      queuedDescription:
        'This file is waiting in the local transcription queue. Progress will appear here automatically once processing begins.',
      processingAriaLabel: 'Transcription progress',
      processingTitle: 'Transcribing audio…',
      processingDescription:
        'Segments will appear here automatically as soon as transcription completes.',
      progressLabel: 'Progress',
      failedTitle: 'Transcription failed',
      failedFallback:
        'Something went wrong while transcribing this file. You can retry the transcription.',
      emptyTitle: 'No transcript segments',
      emptyDescription:
        'Transcription completed, but no speech segments were detected in this recording.',
      heading: 'Transcript',
      segmentCount_one: '{{formattedCount}} segment',
      segmentCount_other: '{{formattedCount}} segments',
      playSegmentAriaLabel: 'Play segment from {{start}}',
      segmentTextAriaLabel: 'Segment text at {{start}}',
      editSegmentAriaLabel: 'Edit segment at {{start}}',
      editedBadge: 'Edited',
      saveErrorTitle: 'Could not save segment',
      saveErrorFallback: 'Could not save segment changes. Please try again.',
    },
  },
} as const

type DeepString<T> = {
  readonly [K in keyof T]: T[K] extends string ? string : DeepString<T[K]>
}

export type TranslationResources = DeepString<typeof en>
