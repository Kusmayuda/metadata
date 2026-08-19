import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const installerName = 'Local-Metadata-Studio-Setup.exe'
const source = resolve(projectRoot, 'dist', installerName)
const releaseDirectory = resolve(projectRoot, 'release')
const destination = resolve(releaseDirectory, installerName)

await mkdir(releaseDirectory, { recursive: true })
await copyFile(source, destination)
console.log(`Installer pengguna: ${destination}`)
