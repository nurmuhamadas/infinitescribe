import assert from 'node:assert/strict'
import { describe, it } from 'node:test'

import { FAQ_ITEMS } from '../components/faq/faq-data.ts'
import {
  buildDocJsonLd,
  buildLandingJsonLd,
  canonicalUrl,
  getAlternateLinks,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_URL,
  OG_IMAGE_WIDTH,
  serializeJsonLd,
  SITE_URL,
} from './seo.ts'
import { LANDING_COPY } from './landing-copy.ts'

describe('seo helpers', () => {
  it('uses the canonical production domain and OG image dimensions', () => {
    assert.equal(SITE_URL, 'https://infinitescribe.nurmuhamadas.dev')
    assert.equal(
      OG_IMAGE_URL,
      'https://infinitescribe.nurmuhamadas.dev/og-image.png',
    )
    assert.equal(OG_IMAGE_WIDTH, 1200)
    assert.equal(OG_IMAGE_HEIGHT, 630)
  })

  it('normalizes canonical URLs for routes and static files', () => {
    assert.equal(canonicalUrl('/'), 'https://infinitescribe.nurmuhamadas.dev/')
    assert.equal(
      canonicalUrl('/docs'),
      'https://infinitescribe.nurmuhamadas.dev/docs/',
    )
    assert.equal(
      canonicalUrl('docs/getting-started/installation'),
      'https://infinitescribe.nurmuhamadas.dev/docs/getting-started/installation/',
    )
    assert.equal(
      canonicalUrl('/docs/guides/export-and-resegmentation/?tab=srt#top'),
      'https://infinitescribe.nurmuhamadas.dev/docs/guides/export-and-resegmentation/',
    )
    assert.equal(
      canonicalUrl('/og-image.png'),
      'https://infinitescribe.nurmuhamadas.dev/og-image.png',
    )
    assert.equal(
      canonicalUrl('/sitemap-index.xml'),
      'https://infinitescribe.nurmuhamadas.dev/sitemap-index.xml',
    )
  })

  it('builds valid SoftwareApplication, WebSite, HowTo, and FAQPage JSON-LD for /', () => {
    const schemas = buildLandingJsonLd()
    assert.equal(schemas.length, 4)

    const byType = new Map(schemas.map((item) => [item['@type'], item]))
    assert.ok(byType.has('SoftwareApplication'))
    assert.ok(byType.has('WebSite'))
    assert.ok(byType.has('HowTo'))
    assert.ok(byType.has('FAQPage'))

    const app = byType.get('SoftwareApplication')
    assert.equal(app?.['@context'], 'https://schema.org')
    assert.equal(app?.url, 'https://infinitescribe.nurmuhamadas.dev/')
    assert.equal(app?.applicationCategory, 'MultimediaApplication')
    assert.equal(app?.operatingSystem, 'Linux, macOS, Windows')
    assert.equal(app?.license, 'https://opensource.org/licenses/AGPL-3.0')
    assert.equal(
      app?.image,
      'https://infinitescribe.nurmuhamadas.dev/og-image.png',
    )

    const website = byType.get('WebSite')
    assert.equal(website?.['@context'], 'https://schema.org')
    assert.equal(website?.name, 'InfiniteScribe')
    assert.equal(website?.url, 'https://infinitescribe.nurmuhamadas.dev/')

    const howTo = byType.get('HowTo')
    assert.equal(howTo?.['@context'], 'https://schema.org')
    assert.match(
      String(howTo?.description),
      /uvx --python 3\.12 infinitescribe/,
    )
    const steps = howTo?.step
    assert.ok(Array.isArray(steps))
    assert.equal(steps.length, 3)
    assert.equal(steps[0]?.position, 1)
    assert.match(String(steps[0]?.text), /uvx --python 3\.12 infinitescribe/)
    assert.equal(steps[1]?.position, 2)
    assert.match(String(steps[1]?.text), /\/settings/)
    assert.equal(steps[2]?.position, 3)
    assert.match(String(steps[2]?.text), /docker compose up -d --build/)

    const faqPage = byType.get('FAQPage')
    assert.equal(faqPage?.['@context'], 'https://schema.org')
    assert.equal(
      faqPage?.['@id'],
      'https://infinitescribe.nurmuhamadas.dev/#faq',
    )
    assert.equal(faqPage?.url, 'https://infinitescribe.nurmuhamadas.dev/#faq')
    assert.equal(faqPage?.inLanguage, 'en')
    const mainEntity = faqPage?.mainEntity
    assert.ok(Array.isArray(mainEntity))
    assert.equal(mainEntity.length, FAQ_ITEMS.length)
    assert.deepEqual(
      mainEntity,
      FAQ_ITEMS.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    )
  })

  it('builds valid TechArticle and BreadcrumbList JSON-LD for /docs/*', () => {
    const schemas = buildDocJsonLd({
      title: 'Export & Re-segmentation',
      description:
        'Re-segment Transcripts on the fly using stored word-level timestamps and export to SRT, CSV, TXT, or multi-format .zip bundles.',
      pathname: '/docs/guides/export-and-resegmentation/',
    })
    assert.equal(schemas.length, 2)

    const byType = new Map(schemas.map((item) => [item['@type'], item]))
    const article = byType.get('TechArticle')
    assert.equal(article?.['@context'], 'https://schema.org')
    assert.equal(article?.headline, 'Export & Re-segmentation')
    assert.equal(
      article?.url,
      'https://infinitescribe.nurmuhamadas.dev/docs/guides/export-and-resegmentation/',
    )
    assert.equal(
      article?.image,
      'https://infinitescribe.nurmuhamadas.dev/og-image.png',
    )

    const breadcrumbs = byType.get('BreadcrumbList')
    assert.equal(breadcrumbs?.['@context'], 'https://schema.org')
    const items = breadcrumbs?.itemListElement
    assert.ok(Array.isArray(items))
    assert.deepEqual(
      items.map((item) => ({
        position: item.position,
        name: item.name,
        item: item.item,
      })),
      [
        {
          position: 1,
          name: 'Home',
          item: 'https://infinitescribe.nurmuhamadas.dev/',
        },
        {
          position: 2,
          name: 'Docs',
          item: 'https://infinitescribe.nurmuhamadas.dev/docs/',
        },
        {
          position: 3,
          name: 'Guides',
          item: 'https://infinitescribe.nurmuhamadas.dev/docs/guides/projects-and-folders/',
        },
        {
          position: 4,
          name: 'Export & Re-segmentation',
          item: 'https://infinitescribe.nurmuhamadas.dev/docs/guides/export-and-resegmentation/',
        },
      ],
    )
  })

  it('avoids duplicate breadcrumb URLs on section landing pages', () => {
    const schemas = buildDocJsonLd({
      title: 'Projects & Folders',
      description: 'Create Projects and organize nested Folders.',
      pathname: '/docs/guides/projects-and-folders/',
    })
    const breadcrumbs = schemas.find(
      (item) => item['@type'] === 'BreadcrumbList',
    )
    const items = breadcrumbs?.itemListElement
    assert.ok(Array.isArray(items))
    assert.deepEqual(
      items.map((item) => item.item),
      [
        'https://infinitescribe.nurmuhamadas.dev/',
        'https://infinitescribe.nurmuhamadas.dev/docs/',
        'https://infinitescribe.nurmuhamadas.dev/docs/guides/projects-and-folders/',
      ],
    )
  })

  it('builds a concise 2-item BreadcrumbList for /docs/ index', () => {
    const schemas = buildDocJsonLd({
      title: 'Introduction',
      description: 'Overview of InfiniteScribe.',
      pathname: '/docs/',
    })
    const breadcrumbs = schemas.find(
      (item) => item['@type'] === 'BreadcrumbList',
    )
    const items = breadcrumbs?.itemListElement
    assert.ok(Array.isArray(items))
    assert.equal(items.length, 2)
    assert.equal(items[0]?.name, 'Home')
    assert.equal(items[1]?.name, 'Docs')
    assert.equal(
      items[1]?.item,
      'https://infinitescribe.nurmuhamadas.dev/docs/',
    )
  })

  it('escapes closing script sequences when serializing JSON-LD', () => {
    const serialized = serializeJsonLd({ name: '</script><script>alert(1)' })
    assert.ok(!serialized.includes('</script>'))
    assert.deepEqual(JSON.parse(serialized), {
      name: '</script><script>alert(1)',
    })
  })

  it('builds hreflang alternate links for English and Indonesian routes', () => {
    assert.deepEqual(getAlternateLinks('/'), {
      en: 'https://infinitescribe.nurmuhamadas.dev/',
      id: 'https://infinitescribe.nurmuhamadas.dev/id/',
      xDefault: 'https://infinitescribe.nurmuhamadas.dev/',
    })
    assert.deepEqual(getAlternateLinks('/id/'), {
      en: 'https://infinitescribe.nurmuhamadas.dev/',
      id: 'https://infinitescribe.nurmuhamadas.dev/id/',
      xDefault: 'https://infinitescribe.nurmuhamadas.dev/',
    })
    assert.deepEqual(getAlternateLinks('/docs/guides/projects-and-folders/'), {
      en: 'https://infinitescribe.nurmuhamadas.dev/docs/guides/projects-and-folders/',
      id: 'https://infinitescribe.nurmuhamadas.dev/id/docs/guides/projects-and-folders/',
      xDefault:
        'https://infinitescribe.nurmuhamadas.dev/docs/guides/projects-and-folders/',
    })
  })

  it('builds localized Indonesian JSON-LD for /id/ with FAQPage parity', () => {
    const schemas = buildLandingJsonLd('id')
    assert.equal(schemas.length, 4)

    const byType = new Map(schemas.map((item) => [item['@type'], item]))
    const website = byType.get('WebSite')
    assert.equal(website?.url, 'https://infinitescribe.nurmuhamadas.dev/id/')
    assert.equal(website?.inLanguage, 'id')

    const howTo = byType.get('HowTo')
    assert.equal(
      howTo?.url,
      'https://infinitescribe.nurmuhamadas.dev/id/docs/getting-started/installation/',
    )
    const steps = howTo?.step
    assert.ok(Array.isArray(steps))
    assert.match(String(steps[0]?.text), /Perintah:/)
    assert.doesNotMatch(String(steps[0]?.text), /\bCommand:/)

    const faqPage = byType.get('FAQPage')
    assert.equal(
      faqPage?.url,
      'https://infinitescribe.nurmuhamadas.dev/id/#faq',
    )
    assert.equal(faqPage?.inLanguage, 'id')
    assert.deepEqual(
      faqPage?.mainEntity,
      LANDING_COPY.id.faq.items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    )
  })

  it('builds localized BreadcrumbList and TechArticle JSON-LD for /id/docs/*', () => {
    const schemas = buildDocJsonLd({
      title: 'Ekspor & Segmentasi Ulang',
      description: 'Segmentasi ulang Transkrip secara lokal.',
      pathname: '/id/docs/guides/export-and-resegmentation/',
      locale: 'id',
    })
    const article = schemas.find((item) => item['@type'] === 'TechArticle')
    assert.equal(article?.inLanguage, 'id')
    assert.deepEqual(article?.isPartOf, {
      '@type': 'WebSite',
      name: 'Dokumentasi InfiniteScribe',
      url: 'https://infinitescribe.nurmuhamadas.dev/id/docs/',
    })
    const breadcrumbs = schemas.find(
      (item) => item['@type'] === 'BreadcrumbList',
    )
    const items = breadcrumbs?.itemListElement
    assert.ok(Array.isArray(items))
    assert.equal(items[0]?.name, 'Beranda')
    assert.equal(items[0]?.item, 'https://infinitescribe.nurmuhamadas.dev/id/')
    assert.equal(items[1]?.name, 'Dokumentasi')
    assert.equal(
      items[1]?.item,
      'https://infinitescribe.nurmuhamadas.dev/id/docs/',
    )
    assert.equal(items[2]?.name, 'Panduan')
    assert.equal(
      items[2]?.item,
      'https://infinitescribe.nurmuhamadas.dev/id/docs/guides/projects-and-folders/',
    )
    assert.equal(items[3]?.name, 'Ekspor & Segmentasi Ulang')
  })
})
