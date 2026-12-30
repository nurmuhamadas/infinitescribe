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
    close: 'Tutup',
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
      NO_ACTIVE_MODEL_DOWNLOAD:
        'Tidak ada unduhan Model Transkripsi yang aktif untuk dibatalkan.',
      MODEL_DOWNLOAD_IN_PROGRESS:
        'Unduhan Model Transkripsi sedang berlangsung untuk “{{model_name}}”.',
      MODEL_DELETE_WHILE_DOWNLOADING:
        'Tidak bisa menghapus Model Transkripsi “{{model_name}}” saat sedang diunduh.',
      MODEL_IN_USE:
        'Tidak bisa menghapus Model Transkripsi “{{model_name}}” karena sedang digunakan oleh transkripsi yang aktif.',
      MODEL_DOWNLOAD_DISK_FULL:
        'Ruang disk tidak cukup untuk mengunduh Model Transkripsi. Kosongkan ruang penyimpanan lalu coba lagi.',
      MODEL_DOWNLOAD_PERMISSION_DENIED:
        'Izin ditolak saat menyimpan Model Transkripsi ke folder cache. Periksa izin folder lalu coba lagi.',
      MODEL_DOWNLOAD_OFFLINE:
        'Tidak bisa mengunduh Model Transkripsi saat mode offline aktif. Nonaktifkan mode offline atau pasang model secara manual.',
      MODEL_DOWNLOAD_TIMEOUT:
        'Unduhan Model Transkripsi kehabisan waktu. Periksa koneksi internetmu lalu coba lagi.',
      MODEL_DOWNLOAD_NETWORK:
        'Tidak bisa terhubung ke Hugging Face untuk mengunduh Model Transkripsi. Periksa koneksi internetmu lalu coba lagi.',
      MODEL_DOWNLOAD_AUTH:
        'Tidak bisa mengakses Model Transkripsi di Hugging Face karena masalah autentikasi atau akses. Periksa pengaturan akses Hugging Face milikmu atau coba lagi nanti.',
      MODEL_DOWNLOAD_NOT_FOUND:
        'Model Transkripsi tidak ditemukan di Hugging Face. Periksa pembaruan InfiniteScribe atau pasang model secara manual.',
      MODEL_DOWNLOAD_RATE_LIMIT:
        'Hugging Face membatasi sementara unduhan Model Transkripsi. Tunggu sebentar lalu coba lagi.',
      MODEL_DOWNLOAD_HF_ERROR:
        'Hugging Face mengembalikan kesalahan saat mengunduh Model Transkripsi. Tunggu sebentar lalu coba lagi.',
      MODEL_DOWNLOAD_FAILED:
        'Gagal mengunduh Model Transkripsi karena kesalahan tak terduga. Periksa log server untuk detailnya.',
    },
    warnings: {
      CUDA_PROBE_FAILED: 'Gagal memeriksa ketersediaan CUDA: {{error}}',
      CUDA_OOM_FALLBACK:
        'Transkripsi sebelumnya beralih dari CUDA ke CPU karena memori CUDA habis. Pilih Model Transkripsi yang lebih kecil atau kosongkan memori GPU.',
      CUDA_MISSING_LIBRARY:
        "GPU NVIDIA terdeteksi, tetapi pustaka CUDA 12 yang diperlukan '{{library}}' tidak bisa dimuat. Transkripsi akan berjalan di CPU hingga pustaka runtime CUDA 12 (cuBLAS 12) terpasang.",
      CUDA_RUNTIME_FALLBACK:
        'Transkripsi beralih dari CUDA ke CPU karena kesalahan runtime CUDA/cuDNN ({{error}}). Transkripsi akan berjalan di CPU hingga CUDA 12 dikonfigurasi dengan benar dan server dimulai ulang.',
      CUDA_NVIDIA_SMI_NO_DEVICES:
        'GPU NVIDIA terdeteksi melalui nvidia-smi, tetapi CTranslate2 melaporkan 0 perangkat CUDA. Pastikan driver NVIDIA dan pustaka runtime CUDA 12 (cuBLAS 12) sudah terpasang.',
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
  settings: {
    title: 'Pengaturan',
    description:
      'Atur preferensi tampilan, pengaturan bawaan transkripsi, Model Transkripsi lokal, dan diagnostik sistem.',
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
    defaults: {
      heading: 'Pengaturan Bawaan Transkripsi',
      description:
        'Pilih Model Transkripsi dan Bahasa Transkripsi bawaan yang otomatis dipilih saat mengunggah File. Ini terpisah dari Bahasa Tampilan.',
      modelLabel: 'Model Transkripsi Bawaan',
      autoModelOption: 'Otomatis (yang pertama tersedia)',
      languageLabel: 'Bahasa Transkripsi Bawaan',
    },
    models: {
      heading: 'Model Transkripsi',
      description:
        'Unduh, pantau, dan hapus model speech-to-text lokal yang tersimpan di perangkat ini.',
      installedCount: '{{installed}} dari {{total}} terpasang',
      actionFailedTitle: 'Tindakan unduhan model gagal',
      startErrorFallback: 'Tidak bisa mulai mengunduh {{model}}.',
      cancelErrorFallback: 'Tidak bisa membatalkan unduhan model.',
      deleteErrorFallback: 'Tidak bisa menghapus {{model}}.',
      cacheDirLabel: 'Direktori cache Whisper',
      unavailable: 'Tidak tersedia',
      refresh: 'Muat ulang',
      refreshing: 'Memuat ulang…',
      loadErrorTitle: 'Tidak bisa memeriksa ketersediaan Model Transkripsi',
      loadErrorDescription:
        'Tidak bisa menjangkau endpoint kapabilitas backend. Pastikan server backend sedang berjalan lalu coba lagi.',
      columns: {
        model: 'Model',
        size: 'Ukuran',
        status: 'Status',
        actions: 'Tindakan',
      },
      descriptions: {
        tiny: 'Paling cepat selesai dengan penggunaan memori paling rendah.',
        base: 'Pilihan ringan untuk draf cepat dan suara yang jelas.',
        small: 'Kecepatan dan akurasi seimbang untuk rekaman sehari-hari.',
        medium:
          'Akurasi lebih tinggi untuk audio yang panjang atau banyak pembicara.',
        'large-v3': 'Akurasi tertinggi untuk audio yang rumit dan aksen berat.',
        'large-v3-turbo':
          'Akurasi mendekati large-v3 dengan proses dekode lebih cepat.',
      },
      progressAriaLabel: 'Mengunduh {{model}}',
      status: {
        downloading: 'Mengunduh',
        installed: 'Terpasang',
        failed: 'Gagal',
        cancelled: 'Dibatalkan',
        missing: 'Belum terpasang',
      },
      download: 'Unduh',
      deleteDialog: {
        titlePrefix: 'Hapus model ',
        titleSuffix: '?',
        description:
          'Ini akan menghapus bobot model yang tersimpan di disk untuk mengosongkan ruang. Kamu bisa mengunduhnya lagi nanti dari Pengaturan.',
        confirm: 'Hapus',
        pending: 'Menghapus…',
        errorTitle: 'Tidak bisa menghapus Model Transkripsi',
      },
    },
    manualInstall: {
      toggle: 'Pemasangan manual / offline',
      intro:
        'Unduh Model Transkripsi lewat terminal di perangkat yang menjalankan backend InfiniteScribe, lalu klik Muat ulang di atas.',
      modelLabel: 'Model',
      modelAriaLabel: 'Model pemasangan manual',
      osTabsAriaLabel: 'Sistem operasi',
      option1Label: 'Opsi 1: Hugging Face CLI',
      option2Label: 'Opsi 2: Python',
      pythonHint:
        'Jalankan di lingkungan tempat InfiniteScribe terpasang ({{shell}})',
      notes: {
        linux:
          'Jalankan salah satu perintah di terminalmu. Secara bawaan, Hugging Face menyimpan file model yang diunduh di ~/.cache/huggingface/hub.',
        macos:
          'Jalankan salah satu perintah di Terminal. Secara bawaan, Hugging Face menyimpan file model yang diunduh di ~/.cache/huggingface/hub.',
        windows:
          'Jalankan salah satu perintah di PowerShell. Secara bawaan, Hugging Face menyimpan file model yang diunduh di %USERPROFILE%\\.cache\\huggingface\\hub.',
      },
      envNotePrefix: 'Untuk memakai lokasi khusus, atur ',
      envNoteMiddle: ' (misalnya ',
      envNoteSuffix: ') sebelum menjalankan backend.',
      activeCacheDir: 'Direktori cache aktif',
      cacheUnavailablePrefix:
        'Direktori cache belum tersedia saat ini. Periksa lingkungan backend atau ',
    },
    system: {
      heading: 'Persyaratan Sistem & Runtime',
      description:
        'Periksa dependensi media lokal, status Unit Pemrosesan aktif, dan konfigurasi runtime backend.',
      loadErrorTitle: 'Tidak bisa memeriksa persyaratan sistem',
      loadErrorDescription:
        'Tidak bisa menjangkau endpoint kapabilitas backend. Pastikan server backend sedang berjalan lalu coba lagi.',
      processingUnit: 'Unit Pemrosesan',
      processingUnitDescription:
        'Perangkat keras yang digunakan faster-whisper / CTranslate2 untuk transkripsi lokal.',
      cudaLabel_one: 'GPU NVIDIA (CUDA · {{formattedCount}} perangkat)',
      cudaLabel_other: 'GPU NVIDIA (CUDA · {{formattedCount}} perangkat)',
      cpuLabel: 'CPU',
      troubleshootButton: 'Pemecahan masalah / Cara memperbaiki',
      warningTitle: 'Peringatan Unit Pemrosesan',
      howToFix: 'Cara memperbaiki',
      storageDirLabel: 'Direktori penyimpanan',
      maxUploadSizeLabel: 'Ukuran unggahan maksimum',
      backendApi: 'API Backend',
      connected: 'Terhubung',
      disconnected: 'Terputus',
    },
    troubleshoot: {
      title: 'Pemecahan masalah Unit Pemrosesan',
      description:
        'Konfigurasi akselerasi GPU NVIDIA (CUDA 12 / cuBLAS 12) atau atasi fallback kehabisan memori CUDA untuk faster-whisper / CTranslate2.',
      transcriptionModelTerm: 'Model Transkripsi',
      osTabsAriaLabel: 'Sistem operasi',
      verifyDriverLabel: 'Periksa driver NVIDIA dan GPU',
      verifyCudaLabel: 'Periksa pustaka CUDA 12 (cuBLAS 12)',
      verifyCudaHint:
        'Jalankan di lingkungan tempat InfiniteScribe terpasang ({{shell}})',
      linux: {
        introBeforeCuda:
          'faster-whisper / CTranslate2 membutuhkan driver NVIDIA dengan pustaka runtime ',
        introBetween:
          ' yang tersedia di library path milikmu. Build CTranslate2 lama yang tertaut cuDNN juga membutuhkan ',
        introEnd: '.',
        noteBeforeCublas: 'Pasang NVIDIA CUDA 12 Toolkit (atau ',
        noteBetween1: '; tambahkan ',
        noteBetween2:
          ' jika memakai build CTranslate2 lama yang tertaut cuDNN), pastikan ',
        noteBetween3: ' menyertakan direktori yang berisi ',
        noteEnd: ', lalu mulai ulang InfiniteScribe.',
      },
      windows: {
        introBeforeCuda:
          'faster-whisper / CTranslate2 membutuhkan driver NVIDIA terbaru serta DLL ',
        introOnPath: ' di ',
        introBetween:
          ' milikmu. Build CTranslate2 lama yang tertaut cuDNN juga membutuhkan ',
        introEnd: '.',
        noteBeforeBin:
          'Pasang NVIDIA CUDA 12 Toolkit untuk Windows (dan cuDNN 9 jika memakai build CTranslate2 lama yang tertaut cuDNN), tambahkan direktori ',
        noteBetween1: ' miliknya (yang berisi ',
        noteBetween2: ') ke ',
        noteEnd:
          ' sistemmu, buka jendela PowerShell baru, lalu mulai ulang InfiniteScribe.',
      },
      oom: {
        heading: 'Pemulihan CUDA out-of-memory (OOM)',
        bullet1Before: 'Pilih ',
        bullet1Between: ' yang lebih kecil (misalnya ',
        bullet1Or: ' atau ',
        bullet1InsteadOf: ' alih-alih ',
        bullet1End: ').',
        bullet2:
          'Tutup proses lain yang membebani GPU untuk mengosongkan VRAM, lalu mulai ulang InfiniteScribe untuk menghapus peringatan fallback dan mengaktifkan kembali CUDA.',
      },
      macos: {
        alertTitle: 'macOS berjalan di CPU',
        alertDescription:
          'faster-whisper / CTranslate2 tidak mendukung GPU Apple Silicon (Metal/MPS) atau CUDA di macOS. Transkripsi berjalan di CPU menggunakan kuantisasi int8.',
        hintBefore: 'Untuk transkripsi yang lebih cepat di macOS, pilih ',
        hintBetween: ' yang lebih kecil seperti ',
        hintOr: ', atau ',
        hintEnd: '.',
      },
    },
    commandBlock: {
      copy: 'Salin perintah',
      copied: 'Tersalin',
    },
  },
  tour: {
    controls: {
      next: 'Lanjut',
      prev: 'Sebelumnya',
      done: 'Selesai',
      progress: '{{current}} dari {{total}}',
    },
    home: {
      projects: {
        title: 'Proyek',
        description:
          'Buat Proyek, rapikan File ke dalam Folder, dan tinjau Transkrip milikmu.',
      },
      docs: {
        title: 'Dokumentasi',
        description:
          'Buka dokumentasi InfiniteScribe kapan saja untuk panduan pemasangan dan pemecahan masalah.',
      },
      theme: {
        title: 'Ganti tema',
        description: 'Beralih antara tema terang dan gelap kapan saja.',
      },
      settings: {
        title: 'Pengaturan',
        description:
          'Mulai dari sini untuk mengunduh Model Transkripsi lokal sebelum mentranskrip File, dan periksa konfigurasi runtime kamu.',
        doneBtnText: 'Buka Pengaturan',
      },
    },
    projectDetail: {
      createFolder: {
        title: 'Buat Folder',
        description: 'Buat Folder untuk merapikan File di dalam Proyek ini.',
      },
      nestedFolders: {
        title: 'Folder bersarang',
        description:
          'Buka Folder atau gunakan menunya untuk membuat Folder bersarang hingga 3 tingkat.',
      },
      dragAndDrop: {
        title: 'Seret dan lepas untuk merapikan',
        description:
          'Seret dan lepas Folder dan File ke Folder lain, pohon Folder di sidebar, atau navigasi jalur untuk memindahkannya.',
      },
    },
    settings: {
      appearance: {
        title: 'Tampilan',
        description:
          'Beralih antara tema Terang dan Gelap serta pilih Bahasa Tampilan untuk perangkat ini.',
      },
      defaults: {
        title: 'Pengaturan Bawaan Transkripsi',
        description:
          'Atur Model Transkripsi dan Bahasa Transkripsi bawaan yang otomatis dipilih saat mengunggah File.',
      },
      models: {
        title: 'Model Transkripsi',
        description:
          'Langkah pertama yang wajib: unduh setidaknya satu Model Transkripsi lokal di sini sebelum mentranskrip File.',
      },
      system: {
        title: 'Persyaratan Sistem & Runtime',
        description:
          'Periksa Unit Pemrosesan aktif (CPU atau GPU CUDA), jalur penyimpanan, dan status koneksi backend.',
      },
    },
  },
}
