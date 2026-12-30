import { INSTALLATION_HREF } from './site-links.ts'

export const SITE_URL = 'https://infinitescribe.nurmuhamadas.dev'

export const DOCS_SITE_TITLE = {
  en: 'InfiniteScribe Docs',
  id: 'Dokumentasi InfiniteScribe',
} as const

export interface DocsSidebarItem {
  readonly label: string
  readonly slug: string
  readonly translations: { readonly id: string }
}

export interface DocsSidebarSection {
  readonly id: string
  readonly label: string
  readonly translations: { readonly id: string }
  readonly landingHref: string
  readonly items: readonly DocsSidebarItem[]
}

export const DOCS_SECTIONS: readonly DocsSidebarSection[] = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    translations: { id: 'Mulai Cepat' },
    landingHref: INSTALLATION_HREF,
    items: [
      {
        label: 'Introduction',
        slug: 'docs',
        translations: { id: 'Pengantar' },
      },
      {
        label: 'Quick Installation',
        slug: 'docs/getting-started/installation',
        translations: { id: 'Instalasi Cepat' },
      },
      {
        label: 'Advanced Configuration',
        slug: 'docs/getting-started/advanced-configuration',
        translations: { id: 'Konfigurasi Lanjutan' },
      },
    ],
  },
  {
    id: 'guides',
    label: 'Guides',
    translations: { id: 'Panduan' },
    landingHref: '/docs/guides/projects-and-folders/',
    items: [
      {
        label: 'Projects & Folders',
        slug: 'docs/guides/projects-and-folders',
        translations: { id: 'Proyek & Folder' },
      },
      {
        label: 'Transcription Models & Languages',
        slug: 'docs/guides/transcription-models-and-languages',
        translations: { id: 'Model Transkripsi & Bahasa' },
      },
      {
        label: 'Reviewing & Editing Transcripts',
        slug: 'docs/guides/reviewing-and-editing-transcripts',
        translations: { id: 'Meninjau & Mengedit Transkrip' },
      },
      {
        label: 'Export & Re-segmentation',
        slug: 'docs/guides/export-and-resegmentation',
        translations: { id: 'Ekspor & Segmentasi Ulang' },
      },
    ],
  },
  {
    id: 'reference',
    label: 'Reference',
    translations: { id: 'Referensi' },
    landingHref: '/docs/reference/settings-and-troubleshooting/',
    items: [
      {
        label: 'Settings & Troubleshooting',
        slug: 'docs/reference/settings-and-troubleshooting',
        translations: { id: 'Pengaturan & Pemecahan Masalah' },
      },
    ],
  },
]

export const STARLIGHT_SIDEBAR = DOCS_SECTIONS.map(
  ({ label, translations, items }) => ({
    label,
    translations: { ...translations },
    items: items.map((item) => ({
      label: item.label,
      slug: item.slug,
      translations: { ...item.translations },
    })),
  }),
)
