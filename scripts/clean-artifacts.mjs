import { rm } from 'node:fs/promises'
import { basename, resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const artifactDirectories = ['dist', 'release']

for (const directory of artifactDirectories) {
  const target = resolve(projectRoot, directory)
  if (basename(target) !== directory || !target.startsWith(`${projectRoot}\\`)) {
    throw new Error(`Target pembersihan tidak aman: ${target}`)
  }
  await rm(target, { recursive: true, force: true })
}
