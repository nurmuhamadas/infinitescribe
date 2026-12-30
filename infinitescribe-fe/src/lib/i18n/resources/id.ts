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
    status: {
      queued: 'Antre',
      processing: 'Diproses',
      completed: 'Selesai',
      failed: 'Gagal',
    },
  },
}
