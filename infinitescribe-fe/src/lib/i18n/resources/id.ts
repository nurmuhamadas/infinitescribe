import type { TranslationResources } from './en'

export const id: TranslationResources = {
  meta: {
    title: 'InfiniteScribe — Transkripsi Lokal',
  },
  common: {
    appName: 'InfiniteScribe',
    backToProjects: 'Kembali ke proyek',
    openProjects: 'Buka proyek',
    tryAgain: 'Coba lagi',
    cancel: 'Batal',
    edit: 'Ubah',
    delete: 'Hapus',
    rename: 'Ganti nama',
    move: 'Pindahkan',
    retry: 'Coba lagi',
    retrying: 'Mencoba lagi…',
    clearSearch: 'Hapus pencarian',
    actionFailed: 'Tindakan gagal',
    actionsFor: 'Tindakan untuk {{name}}',
    optional: '(opsional)',
    or: 'atau',
    save: 'Simpan',
    saving: 'Menyimpan…',
  },
  language: {
    label: 'Bahasa Tampilan',
    description:
      'Pilih bahasa yang digunakan untuk antarmuka dan tautan dokumentasi. Ini tidak mengubah Bahasa Transkripsi.',
    english: 'English',
    englishDescription: 'Antarmuka dan dokumentasi dalam bahasa Inggris.',
    indonesian: 'Bahasa Indonesia',
    indonesianDescription: 'Antarmuka dan dokumentasi dalam bahasa Indonesia.',
    switcherAriaLabel: 'Bahasa Tampilan',
  },
  nav: {
    primaryAriaLabel: 'Utama',
    projects: 'Proyek',
    docs: 'Dokumentasi',
    settings: 'Pengaturan',
    switchToLightTheme: 'Beralih ke tema terang',
    switchToDarkTheme: 'Beralih ke tema gelap',
  },
  health: {
    checking: 'Memeriksa backend…',
    unavailable: 'Backend tidak tersedia (HTTP {{status}})',
    unreachable: 'Backend tidak dapat dijangkau',
    connectedPrefix: 'Terhubung ke backend — status kesehatan',
  },
  errors: {
    serverError: 'Terjadi masalah di sisi kami. Coba lagi sebentar lagi.',
    networkError:
      'Tidak dapat menjangkau server. Periksa koneksimu dan coba lagi.',
    httpStatus: 'Server merespons dengan HTTP {{status}}.',
    unreachable: 'Server tidak dapat dijangkau.',
    tryAgainLater: 'Coba lagi sebentar lagi.',
    codes: {
      INVALID_CURSOR:
        'Penanda halaman tidak lagi valid. Muat ulang dan coba lagi.',
      PROJECT_NOT_FOUND: 'Proyek ini tidak ditemukan.',
      FOLDER_NOT_FOUND: 'Folder ini tidak ditemukan.',
      PARENT_FOLDER_NOT_FOUND: 'Folder tujuan tidak ditemukan.',
      FOLDER_DEPTH_LIMIT:
        'Folder tidak bisa bersarang lebih dari {{max_depth}} tingkat.',
      FOLDER_CYCLE:
        'Tidak bisa memindahkan Folder ke dalam dirinya sendiri atau turunannya.',
      DUPLICATE_FOLDER_NAME: 'Folder dengan nama ini sudah ada di sini.',
      VALIDATION_ERROR: 'Periksa kembali detail yang dikirim dan coba lagi.',
      FILE_NOT_FOUND: 'File ini tidak ditemukan.',
      SEGMENT_NOT_FOUND: 'Segmen ini tidak ditemukan.',
      STORED_MEDIA_NOT_FOUND: 'File media yang tersimpan tidak ditemukan.',
      FILE_TOO_LARGE:
        'Ukuran File melebihi batas maksimum {{max_size_bytes}} byte.',
      MEDIA_FILENAME_REQUIRED: 'Nama File media wajib diisi.',
      UNSUPPORTED_MEDIA_FORMAT: 'Format media tidak didukung: {{extension}}.',
      UNSUPPORTED_MEDIA_FORMAT_NO_EXT: 'Format media tidak didukung.',
      INCOMPATIBLE_LANGUAGE_MODEL:
        'Bahasa Kanton (yue) hanya didukung oleh Model Transkripsi large-v3 dan large-v3-turbo.',
      MODEL_UNAVAILABLE:
        'Model Transkripsi "{{model_name}}" tidak tersedia secara lokal.',
      EMPTY_UPLOADED_FILE: 'File yang diunggah kosong.',
      INVALID_MEDIA_FILE:
        'File yang diunggah bukan rekaman audio atau video yang valid.',
      MEDIA_DURATION_UNKNOWN: 'Tidak dapat menentukan durasi media.',
      MEDIA_DURATION_INVALID: 'Durasi media harus lebih dari nol.',
      FILE_NOT_FAILED:
        'Hanya File yang gagal yang bisa dicoba ulang (status saat ini: {{status}}).',
      FILE_NOT_COMPLETED: 'Hanya File yang selesai yang bisa diekspor.',
      TRANSCRIPTION_DISK_FULL:
        'Ruang disk tidak cukup untuk menyelesaikan transkripsi. Kosongkan ruang penyimpanan lalu coba lagi.',
      TRANSCRIPTION_PERMISSION_DENIED:
        'Izin ditolak saat mengakses File atau menyimpan Transkrip. Periksa izin Folder lalu coba lagi.',
      TRANSCRIPTION_CUDA_OOM:
        'Memori GPU habis saat mentranskrip File ini. Coba gunakan Model Transkripsi yang lebih kecil atau coba lagi.',
      TRANSCRIPTION_CUDA_RUNTIME:
        'Pustaka runtime GPU CUDA tidak ditemukan atau tidak bisa dimuat. Periksa Pengaturan untuk panduan penyiapan GPU atau jalankan di CPU.',
      TRANSCRIPTION_MODEL_MISSING:
        'Model Transkripsi yang dipilih tidak tersedia secara lokal. Unduh di Pengaturan lalu coba lagi.',
      TRANSCRIPTION_INVALID_MEDIA:
        'Tidak dapat mendekode File ini. File mungkin rusak atau menggunakan format audio atau video yang tidak didukung.',
      TRANSCRIPTION_FAILED:
        'Transkripsi gagal karena kesalahan yang tidak terduga. Periksa log server untuk detailnya.',
      TRANSCRIPTION_INTERRUPTED_BY_RESTART:
        'Terhenti karena server dimulai ulang',
    },
  },
  validation: {
    projects: {
      nameRequired: 'Nama Proyek wajib diisi.',
      nameMaxLength: 'Nama Proyek maksimal {{max}} karakter.',
      descriptionMaxLength: 'Deskripsi maksimal {{max}} karakter.',
    },
    folders: {
      nameRequired: 'Nama Folder wajib diisi.',
      nameMaxLength: 'Nama Folder maksimal {{max}} karakter.',
    },
    files: {
      fileRequired: 'Pilih File audio atau video.',
      modelRequired: 'Pilih Model Transkripsi yang tersedia.',
      unsupportedFormat:
        'Format File tidak didukung. Format yang didukung: {{formats}}.',
      tooLarge: 'Ukuran File terlalu besar. Batas maksimum unggahan 500 MB.',
      nameRequired: 'Nama File wajib diisi.',
      nameMaxLength: 'Nama File maksimal {{max}} karakter.',
    },
    export: {
      formatRequired: 'Pilih minimal satu format.',
      invalidNumber: 'Masukkan angka yang valid.',
      maxWordsInt: 'Kata maksimum harus berupa bilangan bulat.',
      maxWordsMin: 'Kata maksimum minimal 1.',
      maxDurationPositive: 'Durasi maksimum harus lebih dari 0.',
      maxCharsInt: 'Karakter maksimum harus berupa bilangan bulat.',
      maxCharsMin: 'Karakter maksimum minimal 1.',
    },
    segments: {
      textRequired: 'Teks Segmen tidak boleh kosong.',
    },
  },
  dashboard: {
    title: 'Ringkasan',
    loadingLabel: 'Memuat dasbor',
    error: {
      title: 'Tidak dapat memuat dasbor',
      description:
        'Pastikan backend dapat dijangkau, lalu coba muat ringkasan lagi.',
    },
    metrics: {
      totalTranscribed: 'Total ditranskrip',
      hoursUnit: 'jam',
      acrossCompletedFiles: 'dari semua File yang selesai',
      defaultDurationNote: 'Durasi audio dan video yang telah selesai',
      completedFiles: 'File selesai',
      projects: 'Proyek',
      durationUnderMinute: '< 1 mnt',
      durationHours: '{{hours}} j',
      durationMinutes: '{{minutes}} mnt',
      durationHoursMinutes: '{{hours}} j {{minutes}} mnt',
    },
    recentFiles: {
      title: 'File terbaru',
      emptyTitle: 'Belum ada File',
      emptyDescription:
        'Buka Proyek untuk mengunggah rekaman audio atau video yang ingin kamu transkrip.',
      columns: {
        file: 'File',
        project: 'Proyek',
        duration: 'Durasi',
        uploaded: 'Diunggah',
        status: 'Status',
      },
    },
  },
  projects: {
    title: 'Proyek',
    description: 'Atur File audio dan video untuk ditranskrip.',
    createProject: 'Buat Proyek',
    loading: 'Memuat Proyek…',
    loadingProject: 'Memuat Proyek…',
    noDescription: 'Tidak ada deskripsi',
    folderCount_one: '{{formattedCount}} Folder',
    folderCount_other: '{{formattedCount}} Folder',
    fileCount_one: '{{formattedCount}} File',
    fileCount_other: '{{formattedCount}} File',
    loadError: 'Tidak dapat memuat Proyek',
    loadProjectError: 'Tidak dapat memuat Proyek',
    notFound: {
      title: 'Proyek tidak ditemukan',
      description: 'Proyek ini tidak ada atau mungkin telah dihapus.',
    },
    toolbar: {
      searchAriaLabel: 'Cari Proyek',
      searchPlaceholder: 'Cari Proyek…',
      sortBy: 'Urutkan',
      sortAriaLabel: 'Urutkan Proyek',
      sortOptions: {
        name_asc: 'Nama (A–Z)',
        name_desc: 'Nama (Z–A)',
        created_desc: 'Terbaru',
        created_asc: 'Terlama',
      },
    },
    empty: {
      title: 'Belum ada Proyek',
      description:
        'Buat Proyek pertamamu untuk mengatur File audio dan video yang akan ditranskrip.',
    },
    noMatch: {
      title: 'Tidak ada Proyek yang cocok',
      description:
        'Tidak ada Proyek yang cocok dengan "{{query}}". Coba kata kunci lain atau hapus filter.',
    },
    pagination: {
      ariaLabel: 'Navigasi halaman Proyek',
      previous: 'Sebelumnya',
      next: 'Berikutnya',
    },
    dialogs: {
      createTitle: 'Buat Proyek',
      editTitle: 'Ubah Proyek',
      createDescription: 'Beri nama Proyekmu dan tambahkan deskripsi opsional.',
      editDescription: 'Perbarui nama dan deskripsi Proyekmu.',
      createSubmit: 'Buat Proyek',
      editSubmit: 'Simpan perubahan',
      creating: 'Membuat…',
      saving: 'Menyimpan…',
      createErrorTitle: 'Tidak dapat membuat Proyek',
      editErrorTitle: 'Tidak dapat memperbarui Proyek',
      clientErrorFallback: 'Periksa kembali detail Proyekmu dan coba lagi.',
      nameLabel: 'Nama',
      namePlaceholder: 'mis. Wawancara pelanggan',
      descriptionLabel: 'Deskripsi',
      descriptionPlaceholder:
        'Rekaman atau Transkrip apa yang disimpan di sini?',
      deleteTitle: 'Hapus Proyek',
      deleteDescription:
        'Yakin ingin menghapus “{{name}}”? Semua Folder dan File di dalamnya juga akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.',
      deleting: 'Menghapus…',
      deleteErrorTitle: 'Tidak dapat menghapus Proyek',
      deleteErrorFallback:
        'Proyek ini tidak dapat dihapus. Mungkin sudah dihapus sebelumnya.',
    },
  },
  folders: {
    heading: 'Folder',
    newFolder: 'Folder baru',
    projectRoot: 'Akar Proyek',
    treeAriaLabel: 'Pohon Folder',
    breadcrumbAriaLabel: 'Jalur Folder',
    loading: 'Memuat Folder…',
    loadingFolder: 'Memuat Folder…',
    loadError: 'Tidak dapat memuat Folder.',
    loadFolderError: 'Tidak dapat memuat Folder',
    loadFolderErrorDescription:
      'Terjadi kesalahan saat memuat Folder untuk Proyek ini.',
    backToRoot: 'Kembali ke akar Proyek',
    expand: 'Perluas {{name}}',
    collapse: 'Ciutkan {{name}}',
    dismissMoveError: 'Tutup pesan kesalahan pemindahan',
    folderCount_one: '{{formattedCount}} Folder',
    folderCount_other: '{{formattedCount}} Folder',
    empty: {
      title: 'Belum ada Folder',
      inFolderTitle: 'Belum ada Folder di {{name}}',
      description: 'Buat Folder untuk mengatur rekaman di dalam Proyek ini.',
      inFolderDescription:
        'Buat Folder untuk mengatur rekaman di dalam Folder ini.',
    },
    notFound: {
      title: 'Folder tidak ditemukan',
      description:
        'Folder ini tidak ada di dalam Proyek ini atau mungkin telah dihapus.',
    },
    search: {
      ariaLabel: 'Cari Folder dan File di {{name}}',
      placeholder: 'Cari Folder dan File di {{name}}…',
      noMatchTitle: 'Tidak ada Folder atau File yang cocok',
      noMatchDescription:
        'Tidak ada hasil di {{name}} yang cocok dengan “{{query}}”.',
    },
    moveReasons: {
      currentFolder: 'Folder saat ini',
      insideThisFolder: 'Di dalam Folder ini',
      currentLocation: 'Lokasi saat ini',
      exceedsMaxDepth: 'Melebihi batas {{max}} tingkat',
    },
    dialogs: {
      destinationAriaLabel: 'Folder tujuan',
      createTitle: 'Folder baru',
      createDescription:
        'Buat Folder untuk mengelompokkan rekaman dan Transkrip terkait.',
      creatingIn: 'Membuat di',
      createSubmit: 'Buat Folder',
      creating: 'Membuat…',
      createErrorTitle: 'Tidak dapat membuat Folder',
      renameTitle: 'Ganti nama Folder',
      renameDescription: 'Masukkan nama baru untuk Folder ini.',
      renameSubmit: 'Simpan perubahan',
      saving: 'Menyimpan…',
      renameErrorTitle: 'Tidak dapat mengganti nama Folder',
      nameLabel: 'Nama',
      namePlaceholder: 'mis. Musim 1',
      clientErrorFallback: 'Periksa kembali nama Folder dan coba lagi.',
      duplicateNameFallback: 'Folder dengan nama ini sudah ada di lokasi ini.',
      deleteTitle: 'Hapus Folder',
      deleteDescription:
        'Yakin ingin menghapus “{{name}}”? Semua Folder dan File di dalamnya juga akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.',
      deleting: 'Menghapus…',
      deleteErrorTitle: 'Tidak dapat menghapus Folder',
      deleteErrorFallback:
        'Folder ini tidak dapat dihapus. Mungkin sudah dihapus sebelumnya.',
      moveFolderTitle: 'Pindahkan Folder',
      moveFolderDescription: 'Pilih tujuan untuk “{{name}}”.',
      moveFolderErrorTitle: 'Tidak dapat memindahkan Folder',
      moveFolderErrorFallback:
        'Tidak dapat memindahkan Folder ini. Coba lagi nanti.',
      moveFileTitle: 'Pindahkan File',
      moveFileDescription: 'Pilih tujuan untuk “{{name}}”.',
      moveFileErrorTitle: 'Tidak dapat memindahkan File',
      moveFileErrorFallback:
        'Tidak dapat memindahkan File ini. Coba lagi nanti.',
      moveSubmit: 'Pindahkan',
      moving: 'Memindahkan…',
    },
  },
  notFound: {
    title: 'Halaman tidak ditemukan',
    description: 'Halaman yang kamu cari tidak ada atau telah dipindahkan.',
  },
  routeError: {
    title: 'Terjadi kesalahan',
    unexpected: 'Terjadi kesalahan yang tidak terduga.',
  },
  settings: {
    appearance: {
      title: 'Tampilan',
      description:
        'Atur bagaimana InfiniteScribe tampil di perangkat ini. Preferensimu langsung tersimpan.',
      themeLabel: 'Tema',
      light: 'Terang',
      lightDescription: 'Tampilan terang bergaya kertas untuk ruangan cerah.',
      dark: 'Gelap',
      darkDescription: 'Tampilan tinta redup silau untuk ruangan gelap.',
    },
  },
  files: {
    heading: 'File',
    uploadFile: 'Unggah File',
    loading: 'Memuat File…',
    loadingFile: 'Memuat File',
    loadError: 'Tidak dapat memuat File',
    loadErrorDescription: 'Terjadi kesalahan saat memuat File di lokasi ini.',
    retryFallback: 'Tidak dapat mencoba ulang transkripsi. Coba lagi nanti.',
    emptyTitle: 'Belum ada File',
    emptyInFolderTitle: 'Belum ada File di {{name}}',
    emptyDescription:
      'File audio dan video yang ditambahkan ke Proyek ini akan muncul di sini untuk ditranskrip.',
    emptyInFolderDescription:
      'File audio dan video yang ditambahkan ke Folder ini akan muncul di sini untuk ditranskrip.',
    status: {
      queued: 'Antre',
      processing: 'Diproses',
      completed: 'Selesai',
      failed: 'Gagal',
    },
    columns: {
      name: 'Nama',
      uploadedAt: 'Diunggah',
      duration: 'Durasi',
      language: 'Bahasa',
      model: 'Model',
      status: 'Status',
      actions: 'Tindakan',
    },
    actions: {
      open: 'Buka File',
      exportTranscript: 'Ekspor Transkrip',
      download: 'Unduh File',
      rename: 'Ganti nama File',
      move: 'Pindahkan File',
      delete: 'Hapus File',
    },
    progressAriaLabel: 'Progres transkripsi untuk {{name}}',
    language: {
      label: 'Bahasa',
      searchPlaceholder: 'Cari bahasa atau kode…',
      searchAriaLabel: 'Cari bahasa',
      empty: 'Bahasa tidak ditemukan.',
      mostUsed: 'Paling sering digunakan',
      allLanguages: 'Semua bahasa',
      requiresModels: 'Memerlukan {{models}}',
      modelIncompatibleError: '{{language}} memerlukan {{models}}.',
    },
    upload: {
      title: 'Unggah File',
      description:
        'Unggah rekaman audio atau video ke Proyek ini untuk dimasukkan ke antrean transkripsi.',
      descriptionInFolder:
        'Unggah rekaman audio atau video ke {{name}} untuk dimasukkan ke antrean transkripsi.',
      submit: 'Transkrip',
      pending: 'Mengunggah…',
      errorTitle: 'Unggahan gagal',
      errorFallback:
        'Tidak dapat mengunggah File ini. Periksa File lalu coba lagi.',
      checkingSetup: 'Memeriksa penyiapan transkripsi lokal…',
      setupErrorTitle: 'Tidak dapat memeriksa penyiapan transkripsi',
      setupErrorDescription:
        'Tidak dapat memverifikasi ketersediaan Model Transkripsi lokal.',
      setupIncompleteTitle: 'Penyiapan transkripsi belum lengkap',
      noModelsPrefix: 'Belum ada Model Transkripsi lokal yang tersedia. Buka',
      noModelsSuffix: 'untuk mengunduh model sebelum mentranskrip.',
      modelLabel: 'Model Transkripsi',
      modelPlaceholder: 'Tidak ada model tersedia',
      modelUnavailable: 'Tidak tersedia',
      fileLabel: 'File audio atau video',
      recordVoice: 'Rekam suara',
      removeFileAriaLabel: 'Hapus File yang dipilih',
      dropPrompt:
        'Letakkan File audio atau video di sini, atau klik untuk memilih',
      supportedSummary: '{{formats}} · hingga 500 MB',
    },
    recording: {
      requesting: 'Meminta akses mikrofon…',
      recording: 'Merekam…',
      stop: 'Hentikan rekaman',
      previewAriaLabel: 'Pratinjau audio yang direkam',
      rerecord: 'Rekam ulang',
      discard: 'Buang',
      permissionDenied:
        'Akses mikrofon ditolak. Izinkan mikrofon di pengaturan browsermu, atau unggah File audio atau video.',
      noMicrophone:
        'Mikrofon tidak ditemukan. Hubungkan mikrofon, atau unggah File audio atau video.',
      startFailed:
        'Tidak dapat memulai perekaman suara. Coba lagi atau unggah File audio atau video.',
      unsupportedBrowser:
        'Perekaman suara tidak didukung di browser ini. Kamu tetap bisa mengunggah File audio atau video di bawah.',
      errorDuringRecording:
        'Terjadi kesalahan saat merekam audio. Coba lagi atau unggah File audio atau video.',
      emptyCapture: 'Tidak ada audio yang terekam. Coba rekam lagi.',
    },
    rename: {
      title: 'Ganti nama File',
      description: 'Masukkan nama tampilan baru untuk File ini.',
      submit: 'Simpan perubahan',
      pending: 'Menyimpan…',
      errorTitle: 'Tidak dapat mengganti nama File',
      errorFallback: 'Periksa kembali nama File dan coba lagi.',
      nameLabel: 'Nama',
      namePlaceholder: 'mis. wawancara-ep1.mp3',
    },
    delete: {
      title: 'Hapus File',
      description:
        'Yakin ingin menghapus “{{name}}”? File media yang tersimpan dan Transkripnya akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.',
      descriptionProcessing:
        'Yakin ingin menghapus “{{name}}”? Transkripsi yang sedang berjalan akan dibatalkan, dan File beserta Transkripnya akan dihapus secara permanen. Tindakan ini tidak dapat dibatalkan.',
      deleting: 'Menghapus…',
      errorTitle: 'Tidak dapat menghapus File',
      errorFallback:
        'File ini tidak dapat dihapus. Mungkin sudah dihapus sebelumnya.',
    },
    export: {
      title: 'Ekspor Transkrip',
      description: 'Pilih format dan batas segmentasi.',
      descriptionForFile: 'Pilih format dan batas segmentasi untuk {{name}}.',
      submit: 'Ekspor',
      pending: 'Mengekspor…',
      errorTitle: 'Tidak dapat mengekspor Transkrip',
      errorFallback: 'Tidak dapat mengekspor Transkrip. Coba lagi nanti.',
      formatsLegend: 'Format',
      formatsHint:
        'Pilih satu format untuk unduhan langsung, atau beberapa format untuk mengunduh berkas .zip.',
      formats: {
        txtHint: 'Teks biasa, satu Segmen per baris',
        csvHint: 'Spreadsheet dengan waktu mulai, selesai, dan teks',
        srtHint: 'Subtitel dengan penanda waktu',
      },
      maxWordsLabel: 'Kata Maksimum per Segmen',
      maxDurationLabel: 'Durasi Maksimum per Segmen',
      maxCharsLabel: 'Karakter Maksimum per Segmen',
      sentenceAwareLabel: 'Segmentasi Sesuai Kalimat',
    },
    detail: {
      breadcrumbAriaLabel: 'Navigasi jalur',
      projectFallback: 'Proyek',
      notFoundTitle: 'File tidak ditemukan',
      notFoundDescription: 'File ini tidak ada atau mungkin telah dihapus.',
      loadErrorTitle: 'Tidak dapat memuat File',
      loadErrorDescription:
        'Terjadi kesalahan saat memuat File ini. Coba lagi nanti.',
      retryErrorTitle: 'Tidak dapat mencoba ulang transkripsi',
      playerAriaLabel: 'Pemutar audio untuk {{name}}',
      play: 'Putar',
      pause: 'Jeda',
      timelineAriaLabel: 'Garis waktu audio',
      timelineValueText: '{{current}} dari {{total}}',
      playbackSpeedAriaLabel: 'Kecepatan putar',
    },
    transcript: {
      queuedTitle: 'Menunggu antrean transkripsi',
      queuedDescription:
        'File ini sedang menunggu dalam antrean transkripsi lokal. Progres akan muncul otomatis saat proses dimulai.',
      processingAriaLabel: 'Progres transkripsi',
      processingTitle: 'Mentranskrip audio…',
      processingDescription:
        'Segmen akan muncul di sini secara otomatis setelah transkripsi selesai.',
      progressLabel: 'Progres',
      failedTitle: 'Transkripsi gagal',
      failedFallback:
        'Terjadi kesalahan saat mentranskrip File ini. Kamu bisa mencoba ulang transkripsi.',
      emptyTitle: 'Belum ada Segmen Transkrip',
      emptyDescription:
        'Transkripsi selesai, tetapi tidak ada segmen suara yang terdeteksi dalam rekaman ini.',
      heading: 'Transkrip',
      segmentCount_one: '{{formattedCount}} Segmen',
      segmentCount_other: '{{formattedCount}} Segmen',
      playSegmentAriaLabel: 'Putar Segmen dari {{start}}',
      segmentTextAriaLabel: 'Teks Segmen pada {{start}}',
      editSegmentAriaLabel: 'Ubah Segmen pada {{start}}',
      editedBadge: 'Diedit',
      saveErrorTitle: 'Tidak dapat menyimpan Segmen',
      saveErrorFallback: 'Tidak dapat menyimpan perubahan Segmen. Coba lagi.',
    },
  },
}
