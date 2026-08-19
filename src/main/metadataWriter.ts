import { execFile } from 'node:child_process'
import { constants as fsConstants, promises as fs } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import vendoredExiftoolPath from 'exiftool-vendored.exe'
import type { AssetRecord, MetadataDraft, OutputAssetResult, ProcessStage } from '../shared/assets'

interface WriterProgress {
  stage: ProcessStage
  percent: number
  message: string
}

type WriterProgressCallback = (progress: WriterProgress) => void

interface ExifToolJson {
  Title?: unknown
  Description?: unknown
  Subject?: unknown
}

const iptcExtensions = new Set(['.jpg', '.jpeg', '.tif', '.tiff'])
const svgMetadataStart = '<!-- Local Metadata Studio XMP: start -->'
const svgMetadataEnd = '<!-- Local Metadata Studio XMP: end -->'

function executablePath(): string {
  return vendoredExiftoolPath.replace('app.asar', 'app.asar.unpacked')
}

function runExifTool(args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolvePromise, rejectPromise) => {
    execFile(
      executablePath(),
      args,
      { windowsHide: true, timeout: 120_000, maxBuffer: 4 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (error) {
          const detail = stderr.trim() || stdout.trim() || error.message
          rejectPromise(new Error(`ExifTool gagal: ${detail}`))
          return
        }
        resolvePromise({ stdout, stderr })
      }
    )
  })
}

function safeOutputPath(outputRoot: string, libraryRoot: string, sourcePath: string): string {
  const relativePath = relative(libraryRoot, sourcePath)
  if (!relativePath || relativePath.startsWith('..') || isAbsolute(relativePath)) {
    throw new Error('Path file tidak valid untuk folder output.')
  }
  const destination = resolve(outputRoot, relativePath)
  const normalizedRoot = resolve(outputRoot).toLocaleLowerCase()
  const normalizedDestination = destination.toLocaleLowerCase()
  if (!normalizedDestination.startsWith(`${normalizedRoot}${sep}`)) {
    throw new Error('Path output berada di luar folder output aktif.')
  }
  return destination
}

function cleanWarnings(stderr: string): string[] {
  return stderr
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('Warning:'))
}

function tagArguments(draft: MetadataDraft, extension: string): string[] {
  const args = [
    '-overwrite_original',
    '-charset',
    'filename=UTF8',
    `-XMP-dc:Title=${draft.title}`,
    `-XMP-dc:Description=${draft.description}`,
    '-XMP-dc:Subject=',
    '-XMP-xmp:CreatorTool=Local Metadata Studio',
    `-XMP-xmp:MetadataDate=${new Date().toISOString()}`,
    ...draft.keywords.map((keyword) => `-XMP-dc:Subject+=${keyword}`)
  ]

  if (iptcExtensions.has(extension)) {
    args.push(
      '-charset',
      'IPTC=UTF8',
      '-IPTC:CodedCharacterSet=UTF8',
      `-IPTC:ObjectName=${draft.title.slice(0, 64)}`,
      `-IPTC:Caption-Abstract=${draft.description}`,
      '-IPTC:Keywords=',
      ...draft.keywords.map((keyword) => `-IPTC:Keywords+=${keyword}`)
    )
  }

  if (extension === '.ai' || extension === '.pdf') {
    args.push(
      `-PDF:Title=${draft.title}`,
      `-PDF:Subject=${draft.description}`,
      `-PDF:Keywords=${draft.keywords.join(', ')}`
    )
  }

  return args
}

function normalizeSubject(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
  if (typeof value === 'string') return value.split(/\s*,\s*/).filter(Boolean)
  return []
}

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function svgXmpBlock(draft: MetadataDraft): string {
  const keywordItems = draft.keywords
    .map((keyword) => `          <rdf:li>${escapeXml(keyword)}</rdf:li>`)
    .join('\n')
  return `${svgMetadataStart}
  <metadata id="local-metadata-studio-xmp">
    <x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Local Metadata Studio">
      <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
        <rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
          <dc:title><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(draft.title)}</rdf:li></rdf:Alt></dc:title>
          <dc:description><rdf:Alt><rdf:li xml:lang="x-default">${escapeXml(draft.description)}</rdf:li></rdf:Alt></dc:description>
          <dc:subject><rdf:Bag>
${keywordItems}
          </rdf:Bag></dc:subject>
          <xmp:CreatorTool>Local Metadata Studio</xmp:CreatorTool>
          <xmp:MetadataDate>${new Date().toISOString()}</xmp:MetadataDate>
        </rdf:Description>
      </rdf:RDF>
    </x:xmpmeta>
  </metadata>
  ${svgMetadataEnd}`
}

async function writeSvgMetadata(filePath: string, draft: MetadataDraft): Promise<void> {
  const source = await fs.readFile(filePath, 'utf8')
  if (source.includes('\0')) throw new Error('SVG bukan teks UTF-8 yang dapat ditulis dengan aman.')
  const existingStart = source.indexOf(svgMetadataStart)
  const existingEnd = source.indexOf(svgMetadataEnd)
  let cleanSource = source
  if (existingStart >= 0 && existingEnd > existingStart) {
    cleanSource = `${source.slice(0, existingStart)}${source.slice(existingEnd + svgMetadataEnd.length)}`
  }

  const rootTag = /<svg\b[^>]*>/i.exec(cleanSource)
  if (!rootTag || rootTag.index === undefined) throw new Error('Root <svg> tidak ditemukan.')
  const insertAt = rootTag.index + rootTag[0].length
  const updated = `${cleanSource.slice(0, insertAt)}\n  ${svgXmpBlock(draft)}${cleanSource.slice(insertAt)}`
  await fs.writeFile(filePath, updated, 'utf8')
}

async function verifySvgMetadata(filePath: string, draft: MetadataDraft): Promise<void> {
  const source = await fs.readFile(filePath, 'utf8')
  const start = source.indexOf(svgMetadataStart)
  const end = source.indexOf(svgMetadataEnd)
  if (start < 0 || end <= start) throw new Error('Blok XMP SVG tidak ditemukan saat verifikasi.')
  const xmp = source.slice(start, end)
  const expectedValues = [draft.title, draft.description, ...draft.keywords].map(escapeXml)
  if (expectedValues.some((value) => !xmp.includes(value))) {
    throw new Error('Verifikasi metadata SVG tidak cocok.')
  }
}

async function verifyMetadata(
  outputPath: string,
  draft: MetadataDraft,
  extension: string
): Promise<void> {
  if (extension === '.svg') {
    await verifySvgMetadata(outputPath, draft)
    return
  }
  const { stdout } = await runExifTool([
    '-j',
    '-XMP-dc:Title',
    '-XMP-dc:Description',
    '-XMP-dc:Subject',
    outputPath
  ])
  const response = JSON.parse(stdout) as ExifToolJson[]
  const metadata = response[0]
  if (!metadata) throw new Error('ExifTool tidak mengembalikan hasil verifikasi.')

  const title = typeof metadata.Title === 'string' ? metadata.Title.trim() : ''
  const description = typeof metadata.Description === 'string' ? metadata.Description.trim() : ''
  const keywords = new Set(normalizeSubject(metadata.Subject).map((keyword) => keyword.trim()))
  const missingKeywords = draft.keywords.filter((keyword) => !keywords.has(keyword))
  if (title !== draft.title || description !== draft.description || missingKeywords.length > 0) {
    throw new Error(
      `Verifikasi metadata tidak cocok${missingKeywords.length ? `; ${missingKeywords.length} keyword hilang` : ''}.`
    )
  }
}

export async function writeMetadataCopy(
  asset: AssetRecord,
  draft: MetadataDraft,
  libraryRoot: string,
  outputRoot: string,
  onProgress: WriterProgressCallback = () => undefined
): Promise<OutputAssetResult> {
  let outputPath: string | null = null
  let workingPath: string | null = null
  try {
    if (!draft.title || !draft.description || draft.keywords.length === 0) {
      throw new Error('Judul, deskripsi, dan keyword harus tersedia sebelum menulis output.')
    }

    outputPath = safeOutputPath(outputRoot, libraryRoot, asset.path)
    const extension = extname(outputPath).toLocaleLowerCase()
    workingPath = `${outputPath}.metadata-working-${process.pid}${extension}`
    onProgress({
      stage: 'copying',
      percent: 88,
      message: `Menyalin file ke ${outputRoot}.`
    })
    await fs.mkdir(dirname(outputPath), { recursive: true })
    await fs.copyFile(asset.path, workingPath, fsConstants.COPYFILE_EXCL)

    onProgress({
      stage: 'embedding',
      percent: 94,
      message: 'Menanam judul, deskripsi, dan keyword ke XMP/IPTC file output.'
    })
    let warnings: string[] = []
    if (extension === '.svg') {
      await writeSvgMetadata(workingPath, draft)
    } else {
      const result = await runExifTool([...tagArguments(draft, extension), workingPath])
      warnings = cleanWarnings(result.stderr)
    }

    onProgress({
      stage: 'verifying',
      percent: 98,
      message: 'Membaca ulang file output untuk memverifikasi metadata.'
    })
    await verifyMetadata(workingPath, draft, extension)
    await fs.rename(workingPath, outputPath)
    workingPath = null

    return {
      assetId: asset.id,
      sourcePath: asset.path,
      outputPath,
      status: 'embedded',
      verified: true,
      metadataFormat: iptcExtensions.has(extension) ? 'XMP+IPTC' : 'XMP',
      message: 'File output dibuat; metadata tertanam dan terverifikasi.',
      warnings
    }
  } catch (error) {
    if (workingPath) await fs.rm(workingPath, { force: true }).catch(() => undefined)
    return {
      assetId: asset.id,
      sourcePath: asset.path,
      outputPath: null,
      status: 'failed',
      verified: false,
      metadataFormat: null,
      message: error instanceof Error ? error.message : 'Metadata gagal ditulis ke file output.',
      warnings: []
    }
  }
}

export async function prepareOutputFolder(
  selectedFolder: string,
  libraryRoot: string
): Promise<{ folder: string; createdSubfolder: boolean }> {
  const source = resolve(libraryRoot).toLocaleLowerCase()
  const selected = resolve(await fs.realpath(selectedFolder))
  const normalizedSelected = selected.toLocaleLowerCase()
  if (normalizedSelected === source || normalizedSelected.startsWith(`${source}${sep}`)) {
    throw new Error(
      'Folder output harus berada di luar folder sumber agar file tidak diproses ulang.'
    )
  }

  const entries = await fs.readdir(selected)
  if (entries.length === 0) return { folder: selected, createdSubfolder: false }

  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, '')
  const runFolder = join(selected, `metadata-ready-${stamp}`)
  await fs.mkdir(runFolder, { recursive: false })
  return { folder: runFolder, createdSubfolder: true }
}
