import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const templatePath = path.join(scriptDir, 'og-image.html')
const outputPath = path.resolve(scriptDir, '../public/og-image.png')
const EXPECTED_WIDTH = 1200
const EXPECTED_HEIGHT = 630

function findChromeBinary() {
  for (const candidate of ['google-chrome', 'chromium', 'chromium-browser']) {
    try {
      const resolved = execFileSync('which', [candidate], {
        encoding: 'utf8',
      }).trim()
      if (resolved) return resolved
    } catch {
      // try next candidate
    }
  }
  throw new Error(
    'Could not find google-chrome, chromium, or chromium-browser on PATH.',
  )
}

function readPngDimensions(filePath) {
  const buf = readFileSync(filePath)
  const signature = '89504e470d0a1a0a'
  if (buf.subarray(0, 8).toString('hex') !== signature) {
    throw new Error(`Invalid PNG signature in ${filePath}`)
  }
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  }
}

if (!existsSync(templatePath)) {
  throw new Error(`Missing OG image template: ${templatePath}`)
}

const chrome = findChromeBinary()
const templateUrl = pathToFileURL(templatePath).href

execFileSync(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    `--window-size=${EXPECTED_WIDTH},${EXPECTED_HEIGHT}`,
    `--screenshot=${outputPath}`,
    templateUrl,
  ],
  { stdio: 'inherit' },
)

const { width, height } = readPngDimensions(outputPath)
if (width !== EXPECTED_WIDTH || height !== EXPECTED_HEIGHT) {
  throw new Error(
    `Expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT} PNG, got ${width}x${height}`,
  )
}

console.log(`Generated ${outputPath} (${width}x${height})`)
