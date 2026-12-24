import { INSTALLATION_HREF } from './site-links.ts'

export const SITE_URL = 'https://infinitescribe.nurmuhamadas.dev'

export interface DocsSidebarItem {
  readonly label: string
  readonly slug: string
}

export interface DocsSidebarSection {
  readonly id: string
  readonly label: string
  readonly landingHref: string
  readonly items: readonly DocsSidebarItem[]
}

export const DOCS_SECTIONS: readonly DocsSidebarSection[] = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    landingHref: INSTALLATION_HREF,
    items: [
      { label: 'Introduction', slug: 'docs' },
      {
        label: 'Quick Installation',
        slug: 'docs/getting-started/installation',
      },
      {
        label: 'Advanced Configuration',
        slug: 'docs/getting-started/advanced-configuration',
      },
    ],
  },
  {
    id: 'guides',
    label: 'Guides',
    landingHref: '/docs/guides/projects-and-folders/',
    items: [
      {
        label: 'Projects & Folders',
        slug: 'docs/guides/projects-and-folders',
      },
      {
        label: 'Transcription Models & Languages',
        slug: 'docs/guides/transcription-models-and-languages',
      },
      {
        label: 'Reviewing & Editing Transcripts',
        slug: 'docs/guides/reviewing-and-editing-transcripts',
      },
      {
        label: 'Export & Re-segmentation',
        slug: 'docs/guides/export-and-resegmentation',
      },
    ],
  },
  {
    id: 'reference',
    label: 'Reference',
    landingHref: '/docs/reference/settings-and-troubleshooting/',
    items: [
      {
        label: 'Settings & Troubleshooting',
        slug: 'docs/reference/settings-and-troubleshooting',
      },
    ],
  },
]

export const STARLIGHT_SIDEBAR = DOCS_SECTIONS.map(({ label, items }) => ({
  label,
  items: items.map((item) => ({ ...item })),
}))
