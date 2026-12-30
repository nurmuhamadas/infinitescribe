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
