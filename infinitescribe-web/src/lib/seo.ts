import { FAQ_ITEMS } from '../components/faq/faq-data.ts'
import {
  LAUNCH_COMMAND,
  QUICKSTART_STEPS,
} from '../components/quickstart/quickstart-data.ts'
import { DOCS_SECTIONS, SITE_URL } from './site-config.ts'
import { GITHUB_URL, INSTALLATION_HREF } from './site-links.ts'

export { SITE_URL }
export const SITE_NAME = 'InfiniteScribe'
export const DOCS_SITE_NAME = 'InfiniteScribe Docs'
export const DEFAULT_TITLE =
  'InfiniteScribe | Unlimited offline transcription, on your own machine'
export const DEFAULT_DESCRIPTION =
  'Self-hosted, offline audio and video transcription using faster-whisper on your own machine.'
export const OG_IMAGE_PATH = '/og-image.png'
export const OG_IMAGE_URL = `${SITE_URL}${OG_IMAGE_PATH}`
export const OG_IMAGE_WIDTH = 1200
export const OG_IMAGE_HEIGHT = 630
export const OG_IMAGE_ALT =
  'InfiniteScribe — Unlimited offline transcription, on your own machine'
export const SITEMAP_PATH = '/sitemap-index.xml'
export const THEME_COLOR_LIGHT = '#f7f8fc'
export const THEME_COLOR_DARK = '#10131a'

export type JsonLdNode = Record<string, unknown>

export interface DocJsonLdInput {
  readonly title: string
  readonly description: string
  readonly pathname: string
}

const DOCS_SECTION_META = new Map(
  DOCS_SECTIONS.map((section) => [
    section.id,
    { label: section.label, href: section.landingHref },
  ]),
)

const FILE_EXTENSION_RE = /\.[a-z0-9]+$/i

export function canonicalUrl(pathname: string): string {
  const withoutOrigin = pathname.startsWith(SITE_URL)
    ? pathname.slice(SITE_URL.length)
    : pathname
  const cleanPath = withoutOrigin.split('#')[0]?.split('?')[0] ?? '/'
  const withLeadingSlash = cleanPath.startsWith('/')
    ? cleanPath
    : `/${cleanPath}`

  if (withLeadingSlash === '/') {
    return `${SITE_URL}/`
  }

  const normalized = withLeadingSlash.replace(/\/{2,}/g, '/')
  if (normalized.endsWith('/') || FILE_EXTENSION_RE.test(normalized)) {
    return `${SITE_URL}${normalized}`
  }

  return `${SITE_URL}${normalized}/`
}

export function buildLandingJsonLd(): JsonLdNode[] {
  const url = canonicalUrl('/')

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      description: DEFAULT_DESCRIPTION,
      url,
      image: OG_IMAGE_URL,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Linux, macOS, Windows',
      license: 'https://opensource.org/licenses/AGPL-3.0',
      isAccessibleForFree: true,
      codeRepository: GITHUB_URL,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: [
        'Offline audio and video transcription using faster-whisper',
        'Projects and nested Folders up to 3 levels deep',
        'Word-level timestamps with inline Segment editing and audio seek',
        'Re-segmentation and export to SRT, CSV, TXT, or .zip bundles',
        'CUDA GPU acceleration with automatic CPU fallback',
        'Live transcription progress via Server-Sent Events (SSE)',
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url,
      description: DEFAULT_DESCRIPTION,
      inLanguage: 'en',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: 'Run InfiniteScribe locally',
      description: `Launch InfiniteScribe locally with ${LAUNCH_COMMAND}, embedded SQLite, built-in PyAV media probing, and in-app faster-whisper Transcription Model downloads.`,
      totalTime: 'PT10M',
      url: canonicalUrl(INSTALLATION_HREF),
      step: QUICKSTART_STEPS.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.title,
        text: `${step.description} Command: ${step.command.replaceAll('\n', ' && ')} ${step.note}`,
        url: canonicalUrl(INSTALLATION_HREF),
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      url: `${url}#faq`,
      inLanguage: 'en',
      mainEntity: FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ]
}

export function buildDocJsonLd({
  title,
  description,
  pathname,
}: DocJsonLdInput): JsonLdNode[] {
  const url = canonicalUrl(pathname)
  const segments = url
    .slice(SITE_URL.length)
    .split('/')
    .filter((segment) => segment.length > 0)

  const breadcrumbItems: Array<{
    '@type': 'ListItem'
    position: number
    name: string
    item: string
  }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: canonicalUrl('/'),
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: 'Docs',
      item: canonicalUrl('/docs/'),
    },
  ]

  if (segments.length >= 2 && segments[0] === 'docs') {
    const sectionKey = segments[1]
    const sectionMeta = sectionKey
      ? DOCS_SECTION_META.get(sectionKey)
      : undefined
    if (sectionMeta && segments.length >= 3) {
      const sectionUrl = canonicalUrl(sectionMeta.href)
      if (sectionUrl !== url) {
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: breadcrumbItems.length + 1,
          name: sectionMeta.label,
          item: sectionUrl,
        })
      }
    }

    breadcrumbItems.push({
      '@type': 'ListItem',
      position: breadcrumbItems.length + 1,
      name: title,
      item: url,
    })
  }

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: title,
      description,
      url,
      image: OG_IMAGE_URL,
      inLanguage: 'en',
      isPartOf: {
        '@type': 'WebSite',
        name: DOCS_SITE_NAME,
        url: canonicalUrl('/docs/'),
      },
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: canonicalUrl('/'),
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: canonicalUrl('/'),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    },
  ]
}

export function serializeJsonLd(data: JsonLdNode): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c')
}
