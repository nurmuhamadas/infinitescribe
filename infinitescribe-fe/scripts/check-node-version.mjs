import { readFileSync } from 'node:fs'

const packageJson = JSON.parse(
  readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
)
const requiredNode = packageJson.engines?.node

if (requiredNode && process.versions.node !== requiredNode) {
  console.error(
    `Node ${requiredNode} is required (current: ${process.versions.node}). Run "nvm use" in infinitescribe-fe before installing.`,
  )
  process.exit(1)
}
