import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import * as prettier from 'prettier'

const write = process.argv.includes('--write')
const repositoryRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], {
  encoding: 'utf8',
}).trim()

const markdownFiles = execFileSync('git', ['ls-files', '-z', '--', '*.md'], {
  cwd: repositoryRoot,
  encoding: 'utf8',
})
  .split('\0')
  .filter(Boolean)
  // Vendored agent skills are not project documentation.
  .filter((file) => !file.startsWith('.agents/'))

const failures = []

// Anchors depend on GitHub's heading slug, so derive them from the file once.
const anchorCache = new Map()

function slugifyHeading(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
}

function anchorsFor(file) {
  if (!anchorCache.has(file)) {
    const source = readFileSync(path.join(repositoryRoot, file), 'utf8')
    const anchors = new Set()
    for (const match of source.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
      anchors.add(slugifyHeading(match[1]))
    }
    for (const match of source.matchAll(
      /<a\s+[^>]*(?:name|id)=["']([^"']+)["']/gi,
    )) {
      anchors.add(match[1])
    }
    anchorCache.set(file, anchors)
  }
  return anchorCache.get(file)
}

function checkAnchor(file, rawAnchor, sourceFile) {
  if (file !== null && !file.endsWith('.md')) {
    return
  }
  const anchor = decodeURIComponent(rawAnchor)
  if (!anchorsFor(file ?? sourceFile).has(anchor)) {
    failures.push(`${sourceFile}: anchor not found: #${anchor}`)
  }
}

function checkLinks(file, source) {
  // Ignore links shown inside fenced blocks and inline code spans.
  const prose = source.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')

  for (const match of prose.matchAll(
    /!?\[[^\]]*\]\(([^)\s]+)(?:\s+["'][^"']*["'])?\)/g,
  )) {
    const target = match[1]
    if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
      continue
    }
    if (target.startsWith('#')) {
      checkAnchor(file, target.slice(1), file)
      continue
    }

    const hashIndex = target.indexOf('#')
    const targetPath = hashIndex === -1 ? target : target.slice(0, hashIndex)
    const anchor = hashIndex === -1 ? '' : target.slice(hashIndex + 1)
    const absolute = path.resolve(
      path.dirname(path.join(repositoryRoot, file)),
      decodeURIComponent(targetPath),
    )

    if (!existsSync(absolute)) {
      failures.push(`${file}: link target not found: ${target}`)
      continue
    }

    if (anchor && statSync(absolute).isFile() && absolute.endsWith('.md')) {
      checkAnchor(path.relative(repositoryRoot, absolute), anchor, file)
    }
  }
}

for (const file of markdownFiles) {
  const absolute = path.join(repositoryRoot, file)
  const source = readFileSync(absolute, 'utf8')
  const config = (await prettier.resolveConfig(absolute)) ?? {}
  const options = { ...config, filepath: absolute }

  if (write) {
    const formatted = await prettier.format(source, options)
    if (formatted !== source) {
      writeFileSync(absolute, formatted)
      console.log(`formatted ${file}`)
    }
  } else if (!(await prettier.check(source, options))) {
    failures.push(`${file}: not formatted (run "pnpm docs:format")`)
  }

  checkLinks(file, source)
}

if (failures.length > 0) {
  for (const failure of failures) {
    console.error(failure)
  }
  process.exitCode = 1
} else {
  console.log(`docs ok (${markdownFiles.length} files)`)
}
