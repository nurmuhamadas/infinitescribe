import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'

const distDir = path.resolve('dist')
const requiredRoutes = [
  {
    file: 'index.html',
    heading: 'Unlimited offline transcription, on your own machine',
  },
  { file: 'docs/index.html', heading: 'Introduction' },
  {
    file: 'docs/getting-started/installation/index.html',
    heading: 'Installation & Local Setup',
  },
  {
    file: 'docs/guides/projects-and-folders/index.html',
    heading: 'Projects & Folders',
  },
  {
    file: 'docs/guides/transcription-models-and-languages/index.html',
    heading: 'Transcription Models & Languages',
  },
  {
    file: 'docs/guides/reviewing-and-editing-transcripts/index.html',
    heading: 'Reviewing & Editing Transcripts',
  },
  {
    file: 'docs/guides/export-and-resegmentation/index.html',
    heading: 'Export & Re-segmentation',
  },
  {
    file: 'docs/reference/settings-and-troubleshooting/index.html',
    heading: 'Settings & Troubleshooting',
  },
]

function collectHtmlFiles(dir) {
  const results = []
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry)
    if (statSync(fullPath).isDirectory()) {
      results.push(...collectHtmlFiles(fullPath))
    } else if (entry.endsWith('.html')) {
      results.push(fullPath)
    }
  }
  return results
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
}

const htmlFiles = collectHtmlFiles(distDir)
const brokenLinks = []

for (const htmlFile of htmlFiles) {
  const html = readFileSync(htmlFile, 'utf8')
  const hrefMatches = html.matchAll(/\shref="([^"]*)"/g)

  for (const match of hrefMatches) {
    const rawHref = match[1]
    if (isExternalOrIgnoredHref(rawHref)) {
      continue
    }
    if (!resolveInternalTarget(rawHref, htmlFile)) {
      brokenLinks.push(`${path.relative(distDir, htmlFile)} -> ${rawHref}`)
    }
  }
}

assert.deepEqual(
  brokenLinks,
  [],
  `Broken internal links detected:\n${brokenLinks.join('\n')}`,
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
  'closing-cta',
]) {
  assert.ok(
    landingHtml.includes(`id="${sectionId}"`),
    `Expected landing page to render the #${sectionId} section`,
  )
}
assert.ok(
  landingHtml.includes('data-hero-canvas="acoustic"'),
  'Expected hero to render the acoustic canvas background',
)
assert.ok(
  landingHtml.includes('data-hero-parallax="frame"'),
  'Expected hero to render the parallax visual frame',
)
assert.ok(
  landingHtml.includes('href="/docs/getting-started/installation/"'),
  'Expected landing page to link directly to /docs/getting-started/installation/',
)
assert.ok(
  landingHtml.includes('href="https://github.com/nurmuhamadas/myscribe"'),
  'Expected landing page to link to the GitHub repository',
)
for (const stepId of ['backend', 'model', 'frontend']) {
  assert.ok(
    landingHtml.includes(`data-quickstart-step="${stepId}"`),
    `Expected quickstart to render step "${stepId}"`,
  )
}
for (const badgeCode of ['en', 'id', 'MIT']) {
  assert.ok(
    landingHtml.includes(`data-quickstart-badge="${badgeCode}"`),
    `Expected quickstart to render badge "${badgeCode}"`,
  )
}
for (const featureId of ['offline', 'organize', 'review']) {
  assert.ok(
    landingHtml.includes(`data-feature="${featureId}"`),
    `Expected landing page to render feature section "${featureId}"`,
  )
}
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

console.log(
  `Smoke test passed: ${requiredRoutes.length} required routes, ${htmlFiles.length} HTML files checked, Pagefind index present.`,
)
