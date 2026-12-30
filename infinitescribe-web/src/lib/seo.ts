import { getLocalizedPath, type WebLocale } from './i18n.ts'
import { LANDING_COPY } from './landing-copy.ts'
import { DOCS_SECTIONS, DOCS_SITE_TITLE, SITE_URL } from './site-config.ts'
import { GITHUB_URL, INSTALLATION_HREF } from './site-links.ts'

export { SITE_URL }
export const SITE_NAME = 'InfiniteScribe'
export const DEFAULT_TITLE = LANDING_COPY.en.seo.title
export const DEFAULT_DESCRIPTION = LANDING_COPY.en.seo.description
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
  readonly locale?: WebLocale
}

export interface AlternateLinks {
  readonly en: string
  readonly id: string
  readonly xDefault: string
}

const DOCS_SECTION_META = new Map(
  DOCS_SECTIONS.map((section) => [
    section.id,
    {
      label: section.label,
      translations: section.translations,
      href: section.landingHref,
    },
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

export function getAlternateLinks(pathname: string): AlternateLinks {
  const enUrl = canonicalUrl(getLocalizedPath(pathname, 'en'))
  const idUrl = canonicalUrl(getLocalizedPath(pathname, 'id'))
  return {
    en: enUrl,
    id: idUrl,
    xDefault: enUrl,
  }
}

export function buildLandingJsonLd(locale: WebLocale = 'en'): JsonLdNode[] {
  const copy = LANDING_COPY[locale]
  const url = canonicalUrl(locale === 'id' ? '/id/' : '/')
  const installUrl = canonicalUrl(getLocalizedPath(INSTALLATION_HREF, locale))
  const commandLabel = locale === 'id' ? 'Perintah' : 'Command'

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: SITE_NAME,
      description: copy.seo.description,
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
      featureList: [...copy.seo.featureList],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: copy.seo.webSiteName,
      url,
      description: copy.seo.description,
      inLanguage: locale,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: copy.seo.howToName,
      description: copy.seo.howToDescription,
      totalTime: 'PT10M',
      url: installUrl,
      step: copy.quickstart.steps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.title,
        text: `${step.description} ${commandLabel}: ${step.command.replaceAll('\n', ' && ')} ${step.note}`,
        url: installUrl,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      url: `${url}#faq`,
      inLanguage: locale,
      mainEntity: copy.faq.items.map((item) => ({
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
  locale = 'en',
}: DocJsonLdInput): JsonLdNode[] {
  const copy = LANDING_COPY[locale]
  const url = canonicalUrl(pathname)
  const segments = url
    .slice(SITE_URL.length)
    .split('/')
    .filter((segment) => segment.length > 0)

  const docsIndex = segments[0] === 'id' ? 1 : 0
  const homeUrl = canonicalUrl(locale === 'id' ? '/id/' : '/')
  const docsUrl = canonicalUrl(locale === 'id' ? '/id/docs/' : '/docs/')

  const breadcrumbItems: Array<{
    '@type': 'ListItem'
    position: number
    name: string
    item: string
  }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: copy.seo.homeLabel,
      item: homeUrl,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: copy.seo.docsLabel,
      item: docsUrl,
    },
  ]

  if (segments.length >= docsIndex + 2 && segments[docsIndex] === 'docs') {
    const sectionKey = segments[docsIndex + 1]
    const sectionMeta = sectionKey
      ? DOCS_SECTION_META.get(sectionKey)
      : undefined
    if (sectionMeta && segments.length >= docsIndex + 3) {
      const sectionUrl = canonicalUrl(
        getLocalizedPath(sectionMeta.href, locale),
      )
      if (sectionUrl !== url) {
        const sectionName =
          locale === 'id' ? sectionMeta.translations.id : sectionMeta.label
        breadcrumbItems.push({
          '@type': 'ListItem',
          position: breadcrumbItems.length + 1,
          name: sectionName,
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
      inLanguage: locale,
      isPartOf: {
        '@type': 'WebSite',
        name: DOCS_SITE_TITLE[locale],
        url: docsUrl,
      },
      author: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: homeUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: SITE_NAME,
        url: homeUrl,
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
