const major = Number(process.versions.node.split('.')[0])

if (major !== 24) {
  console.error(
    `Node 24.x is required (current: ${process.versions.node}). Run "nvm use" in infinitescribe-web before installing.`,
  )
  process.exit(1)
}
