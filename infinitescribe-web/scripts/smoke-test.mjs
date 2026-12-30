import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'

const distDir = path.resolve('dist')
const pkgVersion = JSON.parse(
  readFileSync(path.resolve('package.json'), 'utf8'),
).version
const SITE_ORIGIN = 'https://infinitescribe.nurmuhamadas.dev'
const OG_IMAGE_URL = `${SITE_ORIGIN}/og-image.png`

const requiredRoutes = [
  {
    file: 'index.html',
    canonical: `${SITE_ORIGIN}/`,
    locale: 'en',
    heading: 'Unlimited offline transcription, on your own machine',
    expectedJsonLdTypes: ['SoftwareApplication', 'WebSite', 'HowTo', 'FAQPage'],
  },
  {
    file: 'id/index.html',
    canonical: `${SITE_ORIGIN}/id/`,
    locale: 'id',
    heading: 'Transkripsi offline tanpa batas, langsung di perangkat kamu',
    expectedJsonLdTypes: ['SoftwareApplication', 'WebSite', 'HowTo', 'FAQPage'],
  },
  {
    file: 'docs/index.html',
    canonical: `${SITE_ORIGIN}/docs/`,
    locale: 'en',
    heading: 'Introduction',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/getting-started/installation/index.html',
    canonical: `${SITE_ORIGIN}/docs/getting-started/installation/`,
    locale: 'en',
    heading: 'Quick Installation',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/getting-started/advanced-configuration/index.html',
    canonical: `${SITE_ORIGIN}/docs/getting-started/advanced-configuration/`,
    locale: 'en',
    heading: 'Advanced Configuration',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/guides/projects-and-folders/index.html',
    canonical: `${SITE_ORIGIN}/docs/guides/projects-and-folders/`,
    locale: 'en',
    heading: 'Projects & Folders',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/guides/transcription-models-and-languages/index.html',
    canonical: `${SITE_ORIGIN}/docs/guides/transcription-models-and-languages/`,
    locale: 'en',
    heading: 'Transcription Models & Languages',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/guides/reviewing-and-editing-transcripts/index.html',
    canonical: `${SITE_ORIGIN}/docs/guides/reviewing-and-editing-transcripts/`,
    locale: 'en',
    heading: 'Reviewing & Editing Transcripts',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/guides/export-and-resegmentation/index.html',
    canonical: `${SITE_ORIGIN}/docs/guides/export-and-resegmentation/`,
    locale: 'en',
    heading: 'Export & Re-segmentation',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'docs/reference/settings-and-troubleshooting/index.html',
    canonical: `${SITE_ORIGIN}/docs/reference/settings-and-troubleshooting/`,
    locale: 'en',
    heading: 'Settings & Troubleshooting',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/`,
    locale: 'id',
    heading: 'Pengantar',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/getting-started/installation/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/getting-started/installation/`,
    locale: 'id',
    heading: 'Instalasi Cepat',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/getting-started/advanced-configuration/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/getting-started/advanced-configuration/`,
    locale: 'id',
    heading: 'Konfigurasi Lanjutan',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/guides/projects-and-folders/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/guides/projects-and-folders/`,
    locale: 'id',
    heading: 'Proyek & Folder',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/guides/transcription-models-and-languages/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/guides/transcription-models-and-languages/`,
    locale: 'id',
    heading: 'Model Transkripsi & Bahasa',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/guides/reviewing-and-editing-transcripts/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/guides/reviewing-and-editing-transcripts/`,
    locale: 'id',
    heading: 'Meninjau & Mengedit Transkrip',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/guides/export-and-resegmentation/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/guides/export-and-resegmentation/`,
    locale: 'id',
    heading: 'Ekspor & Segmentasi Ulang',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
  {
    file: 'id/docs/reference/settings-and-troubleshooting/index.html',
    canonical: `${SITE_ORIGIN}/id/docs/reference/settings-and-troubleshooting/`,
    locale: 'id',
    heading: 'Pengaturan & Pemecahan Masalah',
    expectedJsonLdTypes: ['TechArticle', 'BreadcrumbList'],
  },
]

function countMetaTag(html, attr, key) {
  const escapedKey = key.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(
    `<meta[^>]*\\s${attr}="${escapedKey}"[^>]*\\scontent="[^"]+"[^>]*>|<meta[^>]*\\scontent="[^"]+"[^>]*\\s${attr}="${escapedKey}"[^>]*>`,
    'gi',
  )
  return [...html.matchAll(re)].length
}

function countLinkTag(html, rel) {
  const escapedRel = rel.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`<link[^>]*\\srel="${escapedRel}"[^>]*>`, 'gi')
  return [...html.matchAll(re)].length
}

function extractMetaContent(html, attr, key) {
  const escapedKey = key.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(
    `<meta[^>]*\\s${attr}="${escapedKey}"[^>]*\\scontent="([^"]+)"[^>]*>`,
    'i',
  )
  const altRe = new RegExp(
    `<meta[^>]*\\scontent="([^"]+)"[^>]*\\s${attr}="${escapedKey}"[^>]*>`,
    'i',
  )
  return html.match(re)?.[1] ?? html.match(altRe)?.[1] ?? null
}

function extractJsonLdPayloads(html, routeFile) {
  const matches = [
    ...html.matchAll(
      /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi,
    ),
  ]
  return matches.map((match) => {
    const raw = match[1]?.trim() ?? ''
    try {
      return JSON.parse(raw)
    } catch (error) {
      throw new Error(
        `Invalid JSON-LD in ${routeFile}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      )
    }
  })
}

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath)
  const signature = '89504e470d0a1a0a'
  assert.equal(
    buf.subarray(0, 8).toString('hex'),
    signature,
    `Invalid PNG signature for ${filePath}`,
  )
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  }
}

function collectMatchingFiles(dir, extensionRe) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry)
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectMatchingFiles(fullPath, extensionRe))
    } else if (extensionRe.test(entry)) {
      results.push(fullPath)
    }
  }
  return results
}

function collectHtmlFiles(dir) {
  return collectMatchingFiles(dir, /\.html$/i)
}

function resolveInternalTarget(rawHref, sourceFile) {
  const cleanHref = rawHref.split('#')[0].split('?')[0]
  if (!cleanHref) return sourceFile

  const candidate = cleanHref.startsWith('/')
    ? path.join(distDir, cleanHref.slice(1))
    : path.resolve(path.dirname(sourceFile), cleanHref)

  if (existsSync(candidate) && statSync(candidate).isFile()) {
    return candidate
  }

  const indexPath = path.join(candidate, 'index.html')
  if (existsSync(indexPath) && statSync(indexPath).isFile()) {
    return indexPath
  }

  return null
}

function isExternalOrIgnoredHref(rawHref) {
  return (
    !rawHref ||
    rawHref.startsWith('#') ||
    rawHref.startsWith('//') ||
    /^(https?|mailto|tel|data|javascript):/i.test(rawHref) ||
    rawHref.startsWith('/_astro/') ||
    rawHref.startsWith('/pagefind/')
  )
}

function extractInlineScripts(html) {
  return [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/\btype="application\/ld\+json"/i.test(match[0]))
    .map((match) => match[1]?.trim() ?? '')
    .filter(Boolean)
}

function createMockClassList() {
  const classes = new Set()
  return {
    add: (name) => classes.add(name),
    remove: (name) => classes.delete(name),
    contains: (name) => classes.has(name),
    toggle: (name, force) => {
      if (force === undefined) {
        if (classes.has(name)) {
          classes.delete(name)
          return false
        }
        classes.add(name)
        return true
      }
      if (force) {
        classes.add(name)
        return true
      }
      classes.delete(name)
      return false
    },
  }
}

function runBootstrapScript(script, initialStoredTheme, osPrefersLight = true) {
  const store = new Map()
  if (initialStoredTheme !== undefined) {
    store.set('starlight-theme', initialStoredTheme)
  }
  const documentElement = {
    dataset: {},
    classList: createMockClassList(),
  }
  const context = {
    window: {
      localStorage: {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, String(value)),
      },
      matchMedia: (query) => ({
        matches:
          query.includes('prefers-color-scheme: light') && osPrefersLight,
      }),
    },
    document: { documentElement },
  }
  context.localStorage = context.window.localStorage
  context.matchMedia = context.window.matchMedia
  vm.runInNewContext(script, context)
  return {
    theme: documentElement.dataset.theme,
    hasDarkClass: documentElement.classList.contains('dark'),
  }
}

function verifyThemeBootstrap(html, routeFile) {
  const scripts = extractInlineScripts(html)
  const bootstrap = scripts.find(
    (s) =>
      s.includes('starlight-theme') &&
      s.includes('dataset.theme') &&
      !s.includes('addEventListener'),
  )
  assert.ok(bootstrap, `Missing inline theme bootstrap script in ${routeFile}`)
  assert.ok(
    !bootstrap.includes('prefers-color-scheme'),
    `Expected theme bootstrap in ${routeFile} to ignore prefers-color-scheme`,
  )

  for (const [stored, expectedTheme, expectedDark] of [
    [undefined, 'dark', true],
    ['', 'dark', true],
    ['auto', 'dark', true],
    ['dark', 'dark', true],
    ['light', 'light', false],
  ]) {
    const result = runBootstrapScript(bootstrap, stored, true)
    assert.deepEqual(
      result,
      { theme: expectedTheme, hasDarkClass: expectedDark },
      `Unexpected bootstrap result in ${routeFile} for starlight-theme=${String(stored)} with OS light`,
    )
  }
}

function verifyThemeToggleScript(
  html,
  routeFile,
  expectedButtonCount,
  labels = { light: 'Switch to light theme', dark: 'Switch to dark theme' },
) {
  const scripts = extractInlineScripts(html)
  const toggleScripts = scripts.filter(
    (s) => s.includes('data-theme-toggle') && s.includes('addEventListener'),
  )
  assert.equal(
    toggleScripts.length,
    expectedButtonCount,
    `Expected ${expectedButtonCount} inline theme toggle script(s) in ${routeFile}, found ${toggleScripts.length}`,
  )

  const store = new Map()
  const documentElement = {
    dataset: { theme: 'dark' },
    classList: createMockClassList(),
  }
  documentElement.classList.add('dark')

  class MockButton {
    constructor() {
      this.dataset = {
        labelLight: labels.light,
        labelDark: labels.dark,
      }
      this.attributes = new Map()
      this.listeners = new Map()
    }
    setAttribute(name, value) {
      this.attributes.set(name, String(value))
    }
    getAttribute(name) {
      return this.attributes.get(name) ?? null
    }
    addEventListener(type, handler) {
      const list = this.listeners.get(type) ?? []
      list.push(handler)
      this.listeners.set(type, list)
    }
    click() {
      for (const handler of this.listeners.get('click') ?? []) {
        handler()
      }
    }
  }

  const buttons = Array.from(
    { length: expectedButtonCount },
    () => new MockButton(),
  )
  const context = {
    HTMLButtonElement: MockButton,
    window: {
      localStorage: {
        getItem: (key) => (store.has(key) ? store.get(key) : null),
        setItem: (key, value) => store.set(key, String(value)),
      },
    },
    document: {
      documentElement,
      querySelectorAll: (selector) =>
        selector === '[data-theme-toggle]' ? buttons : [],
    },
  }

  for (const script of toggleScripts) {
    vm.runInNewContext(script, context)
  }

  for (const button of buttons) {
    assert.equal(button.getAttribute('aria-label'), labels.light)
    assert.equal(button.getAttribute('title'), labels.light)
  }

  buttons[0].click()
  assert.equal(documentElement.dataset.theme, 'light')
  assert.equal(documentElement.classList.contains('dark'), false)
  assert.equal(store.get('starlight-theme'), 'light')
  for (const button of buttons) {
    assert.equal(button.getAttribute('aria-label'), labels.dark)
    assert.equal(button.getAttribute('title'), labels.dark)
  }

  buttons.at(-1).click()
  assert.equal(documentElement.dataset.theme, 'dark')
  assert.equal(documentElement.classList.contains('dark'), true)
  assert.equal(store.get('starlight-theme'), 'dark')
  for (const button of buttons) {
    assert.equal(button.getAttribute('aria-label'), labels.light)
    assert.equal(button.getAttribute('title'), labels.light)
  }
}

assert.ok(existsSync(distDir), `Build output directory not found: ${distDir}`)

for (const route of requiredRoutes) {
  const filePath = path.join(distDir, route.file)
  assert.ok(existsSync(filePath), `Missing generated route: ${route.file}`)

  const html = readFileSync(filePath, 'utf8')
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i)
  assert.ok(
    titleMatch?.[1]?.trim(),
    `Missing non-empty <title> in ${route.file}`,
  )

  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  const h1Text =
    h1Match?.[1]
      ?.replace(/<[^>]+>/g, '')
      .replaceAll('&amp;', '&')
      .trim() ?? ''
  assert.ok(
    h1Text.includes(route.heading),
    `Expected <h1> in ${route.file} to include "${route.heading}", got "${h1Text}"`,
  )

  assert.equal(
    countLinkTag(html, 'canonical'),
    1,
    `Expected exactly 1 canonical link in ${route.file}`,
  )
  const canonicalMatch = html.match(
    /<link[^>]*\srel="canonical"[^>]*\shref="([^"]+)"[^>]*>/i,
  )
  assert.equal(
    canonicalMatch?.[1],
    route.canonical,
    `Unexpected canonical URL in ${route.file}`,
  )
  assert.equal(
    countLinkTag(html, 'sitemap'),
    1,
    `Expected exactly 1 sitemap link in ${route.file}`,
  )
  assert.match(
    html,
    /<link[^>]*\srel="sitemap"[^>]*\shref="\/sitemap-index\.xml"[^>]*>/i,
    `Missing sitemap link in ${route.file}`,
  )
  assert.ok(
    extractMetaContent(html, 'name', 'theme-color'),
    `Missing theme-color meta tag in ${route.file}`,
  )

  const analyticsElementMatches = [
    ...html.matchAll(/<vercel-analytics\b[^>]*><\/vercel-analytics>/gi),
  ]
  const expectAnalytics = process.env.VERCEL_ENV === 'production'
  assert.equal(
    analyticsElementMatches.length,
    expectAnalytics ? 1 : 0,
    `Expected ${expectAnalytics ? 1 : 0} <vercel-analytics> element(s) in ${route.file} when VERCEL_ENV=${String(process.env.VERCEL_ENV)}`,
  )
  if (expectAnalytics) {
    const expectedPathname = new URL(route.canonical).pathname
    assert.match(
      analyticsElementMatches[0][0],
      new RegExp(
        `\\bdata-pathname="${expectedPathname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`,
      ),
      `Expected <vercel-analytics> in ${route.file} to include data-pathname="${expectedPathname}"`,
    )
    const headEndIndex = html.search(/<\/head>/i)
    const analyticsIndex = html.search(/<vercel-analytics\b/i)
    assert.ok(
      headEndIndex !== -1 && analyticsIndex > headEndIndex,
      `Expected <vercel-analytics> in ${route.file} to render inside <body>, not <head>`,
    )
    const definesElementInline =
      /customElements\.define\((['"`])vercel-analytics\1/.test(html)
    const moduleScriptSrcs = [
      ...html.matchAll(
        /<script[^>]*\btype="module"[^>]*\bsrc="([^"]+)"[^>]*><\/script>/gi,
      ),
    ].map((match) => match[1])
    const definesElementExternal = moduleScriptSrcs.some((src) => {
      if (!src.startsWith('/')) return false
      const scriptPath = path.join(distDir, src.slice(1))
      return (
        existsSync(scriptPath) &&
        /customElements\.define\((['"`])vercel-analytics\1/.test(
          readFileSync(scriptPath, 'utf8'),
        )
      )
    })
    assert.ok(
      definesElementInline || definesElementExternal,
      `Expected @vercel/analytics/astro custom element script in ${route.file}`,
    )
  } else {
    assert.doesNotMatch(
      html,
      /vercel-analytics|\/_vercel\/insights\/script\.js/i,
      `Unexpected Vercel Web Analytics reference in ${route.file} when VERCEL_ENV=${String(process.env.VERCEL_ENV)}`,
    )
  }

  for (const ogProp of [
    'og:type',
    'og:site_name',
    'og:title',
    'og:description',
    'og:url',
    'og:image',
    'og:image:width',
    'og:image:height',
    'og:image:alt',
  ]) {
    assert.equal(
      countMetaTag(html, 'property', ogProp),
      1,
      `Expected exactly 1 ${ogProp} meta tag in ${route.file}`,
    )
    assert.ok(
      extractMetaContent(html, 'property', ogProp),
      `Missing ${ogProp} meta tag in ${route.file}`,
    )
  }
  assert.equal(
    extractMetaContent(html, 'property', 'og:url'),
    route.canonical,
    `Unexpected og:url in ${route.file}`,
  )
  assert.equal(
    extractMetaContent(html, 'property', 'og:image'),
    OG_IMAGE_URL,
    `Unexpected og:image in ${route.file}`,
  )

  for (const twitterName of [
    'twitter:card',
    'twitter:title',
    'twitter:description',
    'twitter:image',
    'twitter:image:alt',
  ]) {
    assert.equal(
      countMetaTag(html, 'name', twitterName),
      1,
      `Expected exactly 1 ${twitterName} meta tag in ${route.file}`,
    )
    assert.ok(
      extractMetaContent(html, 'name', twitterName),
      `Missing ${twitterName} meta tag in ${route.file}`,
    )
  }
  assert.equal(
    extractMetaContent(html, 'name', 'twitter:image'),
    OG_IMAGE_URL,
    `Unexpected twitter:image in ${route.file}`,
  )

  const htmlLangMatch = html.match(/<html[^>]*\slang="([^"]+)"/i)
  assert.equal(
    htmlLangMatch?.[1],
    route.locale,
    `Expected <html lang="${route.locale}"> in ${route.file}, got "${htmlLangMatch?.[1]}"`,
  )
  assert.equal(
    extractMetaContent(html, 'property', 'og:locale'),
    route.locale,
    `Expected og:locale="${route.locale}" in ${route.file}`,
  )
  const routePathname = new URL(route.canonical).pathname
  const enPath = routePathname.startsWith('/id/')
    ? routePathname.slice(3)
    : routePathname
  const idPath = enPath === '/' ? '/id/' : `/id${enPath}`
  const expectedAlternates = [
    ['en', `${SITE_ORIGIN}${enPath}`],
    ['id', `${SITE_ORIGIN}${idPath}`],
    ['x-default', `${SITE_ORIGIN}${enPath}`],
  ]
  for (const [hreflang, href] of expectedAlternates) {
    assert.match(
      html,
      new RegExp(
        `<link[^>]*\\srel="alternate"[^>]*\\shreflang="${hreflang}"[^>]*\\shref="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`,
        'i',
      ),
      `Expected hreflang="${hreflang}" alternate link (${href}) in ${route.file}`,
    )
  }

  const jsonLdPayloads = extractJsonLdPayloads(html, route.file)
  const jsonLdTypes = jsonLdPayloads.map((item) => {
    assert.equal(
      item['@context'],
      'https://schema.org',
      `Unexpected JSON-LD @context in ${route.file}`,
    )
    return item['@type']
  })
  for (const expectedType of route.expectedJsonLdTypes) {
    assert.ok(
      jsonLdTypes.includes(expectedType),
      `Expected JSON-LD @type "${expectedType}" in ${route.file}, found [${jsonLdTypes.join(', ')}]`,
    )
  }
  for (const item of jsonLdPayloads) {
    if (
      item['@type'] === 'TechArticle' ||
      item['@type'] === 'WebSite' ||
      item['@type'] === 'FAQPage'
    ) {
      assert.equal(
        item.inLanguage,
        route.locale,
        `Expected JSON-LD ${item['@type']}.inLanguage="${route.locale}" in ${route.file}`,
      )
    }
  }

  if (route.locale === 'id') {
    const visibleHtml = html
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
    assert.ok(
      !/\bAnda\b/.test(visibleHtml),
      `Expected Indonesian route ${route.file} to use "kamu" register (no "Anda")`,
    )
  }
}

const enDocsDir = path.resolve('src/content/docs/docs')
const idDocsDir = path.resolve('src/content/docs/id/docs')
const enDocFiles = collectMatchingFiles(enDocsDir, /\.mdx?$/i)
  .map((filePath) => path.relative(enDocsDir, filePath))
  .sort()
const idDocFiles = collectMatchingFiles(idDocsDir, /\.mdx?$/i)
  .map((filePath) => path.relative(idDocsDir, filePath))
  .sort()
assert.deepEqual(
  idDocFiles,
  enDocFiles,
  'Expected 1:1 file parity between src/content/docs/docs/ and src/content/docs/id/docs/',
)

const htmlFiles = collectHtmlFiles(distDir)
const brokenLinks = []
const unlocalizedIdLinks = []

for (const htmlFile of htmlFiles) {
  const relFile = path.relative(distDir, htmlFile)
  const html = readFileSync(htmlFile, 'utf8')
  const hrefMatches = html.matchAll(/\shref="([^"]*)"/g)

  for (const match of hrefMatches) {
    const rawHref = match[1]
    if (isExternalOrIgnoredHref(rawHref)) {
      continue
    }
    if (!resolveInternalTarget(rawHref, htmlFile)) {
      brokenLinks.push(`${relFile} -> ${rawHref}`)
    }
  }

  if (relFile === 'id/index.html' || relFile.startsWith('id/')) {
    const scopedIdHtml = html.replace(
      /<nav[^>]*data-language-switcher[^>]*>[\s\S]*?<\/nav>/gi,
      '',
    )
    for (const match of scopedIdHtml.matchAll(/<a\b[^>]*\shref="([^"]*)"/gi)) {
      const rawHref = match[1]
      if (/^\/(?:$|[#?]|docs(?:\/|$|[#?]))/.test(rawHref)) {
        unlocalizedIdLinks.push(`${relFile} -> ${rawHref}`)
      }
    }
  }
}

assert.deepEqual(
  brokenLinks,
  [],
  `Broken internal links detected:\n${brokenLinks.join('\n')}`,
)
assert.deepEqual(
  unlocalizedIdLinks,
  [],
  `Unlocalized internal links detected on Indonesian routes:\n${unlocalizedIdLinks.join('\n')}`,
)

const pagefindDir = path.join(distDir, 'pagefind')
assert.ok(
  existsSync(path.join(pagefindDir, 'pagefind.js')),
  'Missing Pagefind bundle: dist/pagefind/pagefind.js',
)
assert.ok(
  existsSync(path.join(pagefindDir, 'pagefind-entry.json')),
  'Missing Pagefind index metadata: dist/pagefind/pagefind-entry.json',
)

const landingHtml = readFileSync(path.join(distDir, 'index.html'), 'utf8')
assert.ok(
  landingHtml.includes('href="#main-content"') &&
    landingHtml.includes('Skip to main content'),
  'Expected landing page to render a skip-to-main-content link',
)
assert.ok(
  landingHtml.includes('id="main-content"'),
  'Expected landing page <main> to have id="main-content"',
)
assert.ok(
  landingHtml.includes('id="walkthrough"'),
  'Expected landing page to render the #walkthrough section',
)
for (const stageId of ['upload', 'transcribe', 'review', 'export']) {
  assert.ok(
    landingHtml.includes(`data-walkthrough-stage="${stageId}"`),
    `Expected landing page to render walkthrough stage "${stageId}"`,
  )
}

for (const sectionId of [
  'hero',
  'features',
  'export-demo',
  'quickstart',
  'faq',
  'closing-cta',
]) {
  assert.ok(
    landingHtml.includes(`id="${sectionId}"`),
    `Expected landing page to render the #${sectionId} section`,
  )
}

const quickstartIndex = landingHtml.indexOf('id="quickstart"')
const faqIndex = landingHtml.indexOf('id="faq"')
const closingCtaIndex = landingHtml.indexOf('id="closing-cta"')
assert.ok(
  quickstartIndex < faqIndex && faqIndex < closingCtaIndex,
  'Expected #faq section to render between #quickstart and #closing-cta',
)

const faqSectionMatch = landingHtml.match(
  /<section[^>]*id="faq"[^>]*>([\s\S]*?)<\/section>/i,
)
assert.ok(faqSectionMatch?.[1], 'Expected non-empty #faq section markup')
const faqSectionHtml = faqSectionMatch[1]
assert.ok(
  !/<script\b/i.test(faqSectionHtml),
  'Expected #faq section to use zero client-side JavaScript',
)

const faqDetailsMatches = [
  ...faqSectionHtml.matchAll(
    /<details[^>]*data-faq-item="([^"]+)"[^>]*>[\s\S]*?<summary[^>]*>[\s\S]*?<\/summary>[\s\S]*?<\/details>/gi,
  ),
]
assert.equal(
  faqDetailsMatches.length,
  6,
  `Expected 6 native <details>/<summary> FAQ items in #faq, found ${faqDetailsMatches.length}`,
)

const landingJsonLd = extractJsonLdPayloads(landingHtml, 'index.html')
const faqJsonLd = landingJsonLd.find((item) => item['@type'] === 'FAQPage')
assert.ok(faqJsonLd, 'Expected FAQPage JSON-LD payload in dist/index.html')
assert.equal(
  faqJsonLd.url,
  `${SITE_ORIGIN}/#faq`,
  'Expected FAQPage JSON-LD to use canonical #faq URL',
)
assert.ok(
  Array.isArray(faqJsonLd.mainEntity) && faqJsonLd.mainEntity.length === 6,
  'Expected FAQPage JSON-LD mainEntity to contain 6 Question items',
)
for (const entity of faqJsonLd.mainEntity) {
  assert.equal(entity['@type'], 'Question')
  assert.equal(entity.acceptedAnswer?.['@type'], 'Answer')
  assert.ok(
    faqSectionHtml.includes(entity.name),
    `Expected FAQPage Question "${entity.name}" to appear verbatim in #faq HTML`,
  )
  assert.ok(
    faqSectionHtml.includes(entity.acceptedAnswer.text),
    `Expected FAQPage Answer for "${entity.name}" to appear verbatim in #faq HTML`,
  )
}

assert.ok(
  landingHtml.includes('Organize audio and video Files') &&
    !landingHtml.includes('Group audio and video Files'),
  'Expected feature showcase copy to use "Organize audio and video Files"',
)
assert.ok(
  landingHtml.includes('export templates') &&
    !landingHtml.includes('export presets'),
  'Expected review showcase copy to use "export templates"',
)
assert.ok(
  landingHtml.includes('data-hero-canvas="acoustic"'),
  'Expected hero to render the acoustic canvas background',
)
assert.ok(
  landingHtml.includes('data-hero-parallax="frame"'),
  'Expected hero to render the parallax visual frame',
)
assert.ok(
  !landingHtml.includes('client="load"'),
  'Expected landing page to avoid eager client:load island hydration',
)
assert.ok(
  landingHtml.includes('data-theme-toggle'),
  'Expected landing page to render the zero-React theme toggle',
)
assert.match(
  landingHtml,
  /<html[^>]*\sdata-theme="dark"[^>]*\sclass="dark"/i,
  'Expected landing page <html> to default to data-theme="dark" and class="dark"',
)
verifyThemeBootstrap(landingHtml, 'index.html')
verifyThemeToggleScript(landingHtml, 'index.html', 1)

assert.ok(
  !landingHtml.includes('data-docs-version'),
  'Expected landing page navbar not to render the docs version badge',
)

for (const route of requiredRoutes.filter(
  (r) => r.file.startsWith('docs/') || r.file.startsWith('id/docs/'),
)) {
  const docHtml = readFileSync(path.join(distDir, route.file), 'utf8')
  const routePathname = new URL(route.canonical).pathname
  const otherLocalePath =
    route.locale === 'id' ? routePathname.slice(3) : `/id${routePathname}`
  assert.match(
    docHtml,
    /<html[^>]*\sdata-theme="dark"/i,
    `Expected ${route.file} <html> to default to data-theme="dark"`,
  )
  assert.ok(
    !docHtml.includes('starlight-theme-select'),
    `Expected ${route.file} not to render legacy Starlight 3-state theme select`,
  )
  assert.ok(
    docHtml.includes(`data-docs-version="${pkgVersion}"`) &&
      docHtml.includes(`v${pkgVersion}`),
    `Expected ${route.file} navbar to render docs version badge "v${pkgVersion}"`,
  )
  assert.ok(
    docHtml.includes('starlight-lang-select') &&
      docHtml.includes(`value="${otherLocalePath}"`),
    `Expected ${route.file} language switcher to link to "${otherLocalePath}"`,
  )
  const expectedHomeHref = route.locale === 'id' ? '/id/' : '/'
  assert.match(
    docHtml,
    new RegExp(
      `<a[^>]*\\shref="${expectedHomeHref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*class="site-title`,
      'i',
    ),
    `Expected ${route.file} SiteTitle link to point to "${expectedHomeHref}"`,
  )
  verifyThemeBootstrap(docHtml, route.file)
  const themeLabels =
    route.locale === 'id'
      ? { light: 'Beralih ke tema terang', dark: 'Beralih ke tema gelap' }
      : { light: 'Switch to light theme', dark: 'Switch to dark theme' }
  verifyThemeToggleScript(docHtml, route.file, 2, themeLabels)
}
assert.ok(
  landingHtml.includes('data-quickstart-fade'),
  'Expected quickstart code blocks to render the right-edge overflow fade',
)

const fontPreloadMatches = Array.from(
  landingHtml.matchAll(/<link\b[^>]*rel="preload"[^>]*>/gi),
)
  .map((match) => match[0])
  .filter(
    (tag) =>
      /\bas="font"/i.test(tag) &&
      /\btype="font\/woff2"/i.test(tag) &&
      /\bcrossorigin(?==|\s|>|\/)/i.test(tag),
  )

for (const fontSlug of [
  'ibm-plex-sans-latin-wght-normal',
  'instrument-sans-latin-wght-normal',
]) {
  const preloadTag = fontPreloadMatches.find((tag) => tag.includes(fontSlug))
  assert.ok(
    preloadTag,
    `Expected landing page <head> to preload latin variable woff2 font "${fontSlug}" with crossorigin`,
  )
  const hrefMatch = preloadTag.match(/\bhref="([^"]+)"/i)
  assert.ok(
    hrefMatch?.[1],
    `Expected font preload tag for "${fontSlug}" to include an href`,
  )
  const preloadedAsset = path.join(distDir, hrefMatch[1].replace(/^\//, ''))
  assert.ok(
    existsSync(preloadedAsset),
    `Preloaded font asset does not exist in dist: ${hrefMatch[1]}`,
  )
}
assert.ok(
  landingHtml.includes('href="/docs/getting-started/installation/"'),
  'Expected landing page to link directly to /docs/getting-started/installation/',
)
assert.ok(
  landingHtml.includes('href="https://github.com/nurmuhamadas/infinitescribe"'),
  'Expected landing page to link to the GitHub repository',
)
for (const stepId of ['backend', 'model', 'frontend']) {
  assert.ok(
    landingHtml.includes(`data-quickstart-step="${stepId}"`),
    `Expected quickstart to render step "${stepId}"`,
  )
}
for (const badgeCode of ['100', 'AGPL-3.0']) {
  assert.ok(
    landingHtml.includes(`data-quickstart-badge="${badgeCode}"`),
    `Expected quickstart to render badge "${badgeCode}"`,
  )
}
assert.ok(
  landingHtml.includes('100 languages'),
  'Expected landing page to highlight 100 languages',
)
assert.ok(
  !landingHtml.includes('data-quickstart-badge="en"') &&
    !landingHtml.includes('data-quickstart-badge="id"'),
  'Found stale en/id quickstart badges on landing page',
)
for (const featureId of ['offline', 'organize', 'review']) {
  assert.ok(
    landingHtml.includes(`data-feature="${featureId}"`),
    `Expected landing page to render feature section "${featureId}"`,
  )
}
assert.ok(
  landingHtml.includes('data-landing-surface="unified"'),
  'Expected landing page to wrap sections below hero in the unified surface',
)
assert.ok(
  landingHtml.includes('data-surface-rails'),
  'Expected landing page to render architectural vertical guide rails',
)
assert.ok(
  landingHtml.includes('data-surface-seam'),
  'Expected landing page to render architectural section seam ticks',
)
assert.ok(
  !landingHtml.includes('radial-gradient('),
  'Expected landing page HTML to contain no decorative radial-gradient classes',
)
for (const param of [
  'max_words',
  'max_duration',
  'max_chars',
  'sentence_aware',
]) {
  assert.ok(
    landingHtml.includes(param),
    `Expected export demo to render the ${param} control`,
  )
}

assert.ok(
  landingHtml.includes('data-language-switcher') &&
    landingHtml.includes('href="/id/"'),
  'Expected English landing page to include language switcher linking to /id/',
)
assert.equal(
  extractMetaContent(landingHtml, 'property', 'og:locale'),
  'en',
  'Expected English landing page og:locale to be "en"',
)
assert.match(
  landingHtml,
  /<html[^>]*\slang="en"/i,
  'Expected English landing page <html> to have lang="en"',
)
for (const [hreflang, href] of [
  ['en', `${SITE_ORIGIN}/`],
  ['id', `${SITE_ORIGIN}/id/`],
  ['x-default', `${SITE_ORIGIN}/`],
]) {
  assert.match(
    landingHtml,
    new RegExp(
      `<link[^>]*\\srel="alternate"[^>]*\\shreflang="${hreflang}"[^>]*\\shref="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`,
      'i',
    ),
    `Expected hreflang="${hreflang}" alternate link on dist/index.html`,
  )
}

const idLandingHtml = readFileSync(path.join(distDir, 'id/index.html'), 'utf8')
assert.match(
  idLandingHtml,
  /<html[^>]*\slang="id"[^>]*\sdata-theme="dark"[^>]*\sclass="dark"/i,
  'Expected Indonesian landing page <html> to have lang="id" and dark default',
)
assert.equal(
  extractMetaContent(idLandingHtml, 'property', 'og:locale'),
  'id',
  'Expected Indonesian landing page og:locale to be "id"',
)
for (const [hreflang, href] of [
  ['en', `${SITE_ORIGIN}/`],
  ['id', `${SITE_ORIGIN}/id/`],
  ['x-default', `${SITE_ORIGIN}/`],
]) {
  assert.match(
    idLandingHtml,
    new RegExp(
      `<link[^>]*\\srel="alternate"[^>]*\\shreflang="${hreflang}"[^>]*\\shref="${href.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`,
      'i',
    ),
    `Expected hreflang="${hreflang}" alternate link on dist/id/index.html`,
  )
}
assert.ok(
  idLandingHtml.includes('data-language-switcher') &&
    idLandingHtml.includes('href="/"') &&
    idLandingHtml.includes('aria-current="page"'),
  'Expected Indonesian landing page to include language switcher linking back to /',
)
assert.ok(
  idLandingHtml.includes('href="#main-content"') &&
    idLandingHtml.includes('Lompat ke konten utama'),
  'Expected Indonesian landing page to render localized skip-to-main-content link',
)
for (const stageId of ['upload', 'transcribe', 'review', 'export']) {
  assert.ok(
    idLandingHtml.includes(`data-walkthrough-stage="${stageId}"`),
    `Expected Indonesian landing page to render walkthrough stage "${stageId}"`,
  )
}
for (const sectionId of [
  'hero',
  'features',
  'export-demo',
  'quickstart',
  'faq',
  'closing-cta',
]) {
  assert.ok(
    idLandingHtml.includes(`id="${sectionId}"`),
    `Expected Indonesian landing page to render #${sectionId}`,
  )
}
const idFaqMatch = idLandingHtml.match(
  /<section[^>]*id="faq"[^>]*>([\s\S]*?)<\/section>/i,
)
assert.ok(idFaqMatch?.[1], 'Expected non-empty #faq section on /id/')
const idFaqJsonLd = extractJsonLdPayloads(idLandingHtml, 'id/index.html').find(
  (item) => item['@type'] === 'FAQPage',
)
assert.ok(idFaqJsonLd, 'Expected FAQPage JSON-LD payload in dist/id/index.html')
assert.equal(idFaqJsonLd.url, `${SITE_ORIGIN}/id/#faq`)
assert.equal(idFaqJsonLd.inLanguage, 'id')
assert.equal(idFaqJsonLd.mainEntity.length, 6)
for (const entity of idFaqJsonLd.mainEntity) {
  assert.ok(
    idFaqMatch[1].includes(entity.name),
    `Expected Indonesian FAQPage Question "${entity.name}" verbatim in #faq HTML`,
  )
  assert.ok(
    idFaqMatch[1].includes(entity.acceptedAnswer.text),
    `Expected Indonesian FAQPage Answer for "${entity.name}" verbatim in #faq HTML`,
  )
}
verifyThemeBootstrap(idLandingHtml, 'id/index.html')
verifyThemeToggleScript(idLandingHtml, 'id/index.html', 1, {
  light: 'Beralih ke tema terang',
  dark: 'Beralih ke tema gelap',
})
for (const param of [
  'max_words',
  'max_duration',
  'max_chars',
  'sentence_aware',
]) {
  assert.ok(
    idLandingHtml.includes(param),
    `Expected Indonesian export demo to render the ${param} control`,
  )
}
assert.ok(
  idLandingHtml.includes('100 bahasa'),
  'Expected Indonesian landing page to highlight 100 bahasa',
)
assert.ok(
  idLandingHtml.includes('href="/id/docs/getting-started/installation/"'),
  'Expected Indonesian landing page to link directly to /id/docs/getting-started/installation/',
)
assert.ok(
  idLandingHtml.includes('href="/id/docs/"'),
  'Expected Indonesian landing page to link to /id/docs/',
)

const ogImagePath = path.join(distDir, 'og-image.png')
assert.ok(
  existsSync(ogImagePath),
  'Missing social preview image: dist/og-image.png',
)
const ogDimensions = readPngDimensions(ogImagePath)
assert.deepEqual(
  ogDimensions,
  { width: 1200, height: 630 },
  `Expected dist/og-image.png to be 1200x630, got ${ogDimensions.width}x${ogDimensions.height}`,
)

const sitemapIndexPath = path.join(distDir, 'sitemap-index.xml')
const sitemapZeroPath = path.join(distDir, 'sitemap-0.xml')
assert.ok(existsSync(sitemapIndexPath), 'Missing dist/sitemap-index.xml')
assert.ok(existsSync(sitemapZeroPath), 'Missing dist/sitemap-0.xml')
assert.ok(
  readFileSync(sitemapIndexPath, 'utf8').includes(SITE_ORIGIN),
  'Expected sitemap-index.xml to reference canonical site origin',
)
assert.ok(
  readFileSync(sitemapZeroPath, 'utf8').includes(SITE_ORIGIN),
  'Expected sitemap-0.xml to reference canonical site origin',
)

const robotsPath = path.join(distDir, 'robots.txt')
assert.ok(existsSync(robotsPath), 'Missing dist/robots.txt')
const robotsTxt = readFileSync(robotsPath, 'utf8')
assert.ok(
  robotsTxt.includes(`Sitemap: ${SITE_ORIGIN}/sitemap-index.xml`),
  'Expected robots.txt to include canonical sitemap URL',
)
for (const bot of [
  'GPTBot',
  'OAI-SearchBot',
  'ClaudeBot',
  'PerplexityBot',
  'Google-Extended',
]) {
  assert.match(
    robotsTxt,
    new RegExp(`User-agent:\\s*${bot}\\s+Allow:\\s*/`, 'i'),
    `Expected robots.txt to explicitly allow ${bot}`,
  )
}

const staleLanguagePatterns = [
  /English\s*(?:&amp;|&|and)\s*Indonesian/i,
  /two supported/i,
  /English\s*\(`?en`?\)\s*or\s*Indonesian\s*\(`?id`?\)/i,
]

for (const llmFile of ['llms.txt', 'llms-full.txt']) {
  const llmPath = path.join(distDir, llmFile)
  assert.ok(existsSync(llmPath), `Missing dist/${llmFile}`)
  const content = readFileSync(llmPath, 'utf8')
  assert.ok(
    content.includes(SITE_ORIGIN),
    `Expected ${llmFile} to include canonical ${SITE_ORIGIN} links`,
  )
  assert.ok(
    !content.includes('https://infinitescribe.dev'),
    `Found placeholder domain in ${llmFile}`,
  )
  assert.ok(
    content.includes('100'),
    `Expected ${llmFile} to reference 100 supported languages`,
  )
  for (const pattern of staleLanguagePatterns) {
    assert.ok(
      !pattern.test(content),
      `Found stale 2-language claim matching ${pattern} in ${llmFile}`,
    )
  }
}

for (const htmlFile of htmlFiles) {
  const rel = path.relative(distDir, htmlFile)
  const html = readFileSync(htmlFile, 'utf8')
  // Strip Display Language switcher chrome so EN/ID UI toggles do not false-positive
  // on stale 2-language transcription claims.
  const scopedHtml = html.replace(
    /<nav[^>]*data-language-switcher[^>]*>[\s\S]*?<\/nav>/gi,
    '',
  )
  for (const pattern of staleLanguagePatterns) {
    assert.ok(
      !pattern.test(scopedHtml),
      `Found stale 2-language copy matching ${pattern} in ${rel}`,
    )
  }
}

const WHISPER_LANGUAGE_CODES = [
  'af',
  'am',
  'ar',
  'as',
  'az',
  'ba',
  'be',
  'bg',
  'bn',
  'bo',
  'br',
  'bs',
  'ca',
  'cs',
  'cy',
  'da',
  'de',
  'el',
  'en',
  'es',
  'et',
  'eu',
  'fa',
  'fi',
  'fo',
  'fr',
  'gl',
  'gu',
  'ha',
  'haw',
  'he',
  'hi',
  'hr',
  'ht',
  'hu',
  'hy',
  'id',
  'is',
  'it',
  'ja',
  'jw',
  'ka',
  'kk',
  'km',
  'kn',
  'ko',
  'la',
  'lb',
  'ln',
  'lo',
  'lt',
  'lv',
  'mg',
  'mi',
  'mk',
  'ml',
  'mn',
  'mr',
  'ms',
  'mt',
  'my',
  'ne',
  'nl',
  'nn',
  'no',
  'oc',
  'pa',
  'pl',
  'ps',
  'pt',
  'ro',
  'ru',
  'sa',
  'sd',
  'si',
  'sk',
  'sl',
  'sn',
  'so',
  'sq',
  'sr',
  'su',
  'sv',
  'sw',
  'ta',
  'te',
  'tg',
  'th',
  'tk',
  'tl',
  'tr',
  'tt',
  'uk',
  'ur',
  'uz',
  'vi',
  'yi',
  'yo',
  'zh',
  'yue',
]
const modelsGuideHtml = readFileSync(
  path.join(
    distDir,
    'docs/guides/transcription-models-and-languages/index.html',
  ),
  'utf8',
)
assert.equal(WHISPER_LANGUAGE_CODES.length, 100)
for (const code of WHISPER_LANGUAGE_CODES) {
  assert.match(
    modelsGuideHtml,
    new RegExp(`<code[^>]*>${code}</code>`),
    `Expected language code "${code}" in Transcription Models & Languages guide`,
  )
}
assert.match(
  modelsGuideHtml,
  /<td>Cantonese\s*\(<code[^>]*>large-v3<\/code>\s*\/\s*<code[^>]*>large-v3-turbo<\/code>\s*only\)<\/td>/i,
  'Expected Cantonese row to note large-v3 / large-v3-turbo requirement',
)

const projectsGuideHtml = readFileSync(
  path.join(distDir, 'docs/guides/projects-and-folders/index.html'),
  'utf8',
)
assert.match(
  projectsGuideHtml,
  /100\s+supported\s+languages/,
  'Expected Projects & Folders guide to mention 100 supported languages',
)

const idModelsGuideHtml = readFileSync(
  path.join(
    distDir,
    'id/docs/guides/transcription-models-and-languages/index.html',
  ),
  'utf8',
)
for (const code of WHISPER_LANGUAGE_CODES) {
  assert.match(
    idModelsGuideHtml,
    new RegExp(`<code[^>]*>${code}</code>`),
    `Expected language code "${code}" in Indonesian Transcription Models & Languages guide`,
  )
}
assert.match(
  idModelsGuideHtml,
  /<td>Kanton\s*\(hanya\s*<code[^>]*>large-v3<\/code>\s*\/\s*<code[^>]*>large-v3-turbo<\/code>\)<\/td>/i,
  'Expected Indonesian Cantonese row to note large-v3 / large-v3-turbo requirement',
)

const idProjectsGuideHtml = readFileSync(
  path.join(distDir, 'id/docs/guides/projects-and-folders/index.html'),
  'utf8',
)
assert.match(
  idProjectsGuideHtml,
  /100\s+bahasa\s+yang\s+didukung/,
  'Expected Indonesian Projects & Folders guide to mention 100 bahasa yang didukung',
)

console.log(
  `Smoke test passed: ${requiredRoutes.length} required routes, ${htmlFiles.length} HTML files checked, Pagefind index, SEO metadata, JSON-LD, OG image, sitemap, robots.txt, and llms*.txt verified.`,
)
