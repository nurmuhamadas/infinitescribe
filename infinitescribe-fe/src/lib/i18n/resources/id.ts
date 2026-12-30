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
