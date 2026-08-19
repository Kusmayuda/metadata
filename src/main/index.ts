import { createHash } from 'node:crypto'
import { promises as fs } from 'node:fs'
import type { Dirent } from 'node:fs'
import { extname, join, relative, resolve, sep } from 'node:path'
import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron'
import type { IpcMainInvokeEvent } from 'electron'
import { electronApp, is, optimizer } from '@electron-toolkit/utils'
import type {
  AssetKind,
  AssetRecord,
  ExportFormat,
  ExportItem,
  MetadataDraft,
  OutputAssetResult,
  ProcessAssetResult,
  ProcessProgressEvent,
  ProcessStage,
  ScanError,
  ScanResult,
  StudioSettings
} from '../shared/assets'
import { marketplaceIds, MAX_KEYWORDS_PER_ASSET } from '../shared/assets'
import { generateWithAiProvider, testAiProvider } from './ai'
import { exportMetadata } from './export'
import { prepareOutputFolder, writeMetadataCopy } from './metadataWriter'
import { createAssetPreview } from './preview'
import { registerUpdaterIpc, startAutomaticUpdateChecks } from './updater'
import {
  addGeminiKey,
  getDrafts,
  getGeminiKeySummaries,
  getSettings,
  removeGeminiKey,
  saveDraft,
  saveSettings
} from './store'
import icon from '../../resources/icon.png?asset'

const MAX_SCANNED_FILES = 10_000
const extensionsByKind = new Map<string, AssetKind>([
  ['.jpg', 'image'],
  ['.jpeg', 'image'],
  ['.png', 'image'],
  ['.webp', 'image'],
  ['.gif', 'image'],
  ['.tif', 'image'],
  ['.tiff', 'image'],
  ['.bmp', 'image'],
  ['.heic', 'image'],
  ['.mp4', 'video'],
  ['.mov', 'video'],
  ['.m4v', 'video'],
  ['.avi', 'video'],
  ['.mkv', 'video'],
  ['.webm', 'video'],
  ['.svg', 'vector'],
  ['.eps', 'vector'],
  ['.ai', 'vector']
])

let activeLibraryRoot: string | null = null
let activeOutputRoot: string | null = null

if (is.dev) {
  app.setPath('userData', join(app.getPath('appData'), 'Local Metadata Studio Dev'))
}

function createWindow(): void {
  const mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 980,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#f8fafc',
    ...(process.platform === 'linux' ? { icon } : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.on('ready-to-show', () => mainWindow.show())

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const protocol = new URL(url).protocol
      if (protocol === 'https:' || protocol === 'http:') void shell.openExternal(url)
    } catch {
      // Invalid and non-web URLs stay blocked.
    }
    return { action: 'deny' }
  })

  if (is.dev && process.env['ELECTRON_RENDERER_URL']) {
    void mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    void mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

function assetId(filePath: string): string {
  return createHash('sha256').update(filePath.toLocaleLowerCase()).digest('hex').slice(0, 20)
}

async function scanFolder(folder: string): Promise<Omit<ScanResult, 'canceled' | 'folder'>> {
  const assets: AssetRecord[] = []
  const errors: ScanError[] = []
  const pendingDirectories = [folder]
  let unsupportedCount = 0
  let truncated = false

  while (pendingDirectories.length > 0 && !truncated) {
    const currentDirectory = pendingDirectories.pop()!
    let entries: Dirent[]

    try {
      entries = await fs.readdir(currentDirectory, { withFileTypes: true })
    } catch (error) {
      errors.push({
        path: currentDirectory,
        message: error instanceof Error ? error.message : 'Folder tidak dapat dibaca.'
      })
      continue
    }

    entries.sort((left, right) => left.name.localeCompare(right.name))

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue
      const fullPath = join(currentDirectory, entry.name)

      if (entry.isDirectory()) {
        pendingDirectories.push(fullPath)
        continue
      }

      if (!entry.isFile()) continue
      const extension = extname(entry.name).toLocaleLowerCase()
      const kind = extensionsByKind.get(extension)
      if (!kind) {
        unsupportedCount += 1
        continue
      }

      try {
        const stats = await fs.stat(fullPath)
        assets.push({
          id: assetId(fullPath),
          path: fullPath,
          relativePath: relative(folder, fullPath),
          name: entry.name,
          extension: extension.slice(1).toLocaleUpperCase(),
          kind,
          size: stats.size,
          modifiedAt: stats.mtime.toISOString()
        })
      } catch (error) {
        errors.push({
          path: fullPath,
          message: error instanceof Error ? error.message : 'File tidak dapat diperiksa.'
        })
      }

      if (assets.length >= MAX_SCANNED_FILES) {
        truncated = true
        break
      }
    }
  }

  assets.sort((left, right) => left.relativePath.localeCompare(right.relativePath))
  return { assets, unsupportedCount, truncated, errors }
}

function isInsideActiveLibrary(filePath: string): boolean {
  if (!activeLibraryRoot) return false
  const root = resolve(activeLibraryRoot).toLocaleLowerCase()
  const candidate = resolve(filePath).toLocaleLowerCase()
  return candidate === root || candidate.startsWith(`${root}${sep}`)
}

function isValidAsset(value: unknown): value is AssetRecord {
  if (!value || typeof value !== 'object') return false
  const asset = value as Partial<AssetRecord>
  return (
    typeof asset.id === 'string' &&
    typeof asset.path === 'string' &&
    typeof asset.name === 'string' &&
    typeof asset.relativePath === 'string' &&
    typeof asset.extension === 'string' &&
    typeof asset.kind === 'string' &&
    typeof asset.size === 'number' &&
    typeof asset.modifiedAt === 'string' &&
    asset.id === assetId(asset.path) &&
    isInsideActiveLibrary(asset.path)
  )
}

function isValidDraft(value: unknown): value is MetadataDraft {
  if (!value || typeof value !== 'object') return false
  const draft = value as Partial<MetadataDraft>
  return (
    typeof draft.assetId === 'string' &&
    typeof draft.filePath === 'string' &&
    draft.assetId === assetId(draft.filePath) &&
    isInsideActiveLibrary(draft.filePath) &&
    typeof draft.title === 'string' &&
    typeof draft.description === 'string' &&
    Array.isArray(draft.keywords) &&
    draft.keywords.length <= MAX_KEYWORDS_PER_ASSET &&
    draft.keywords.every((keyword) => typeof keyword === 'string') &&
    (draft.marketplace === null ||
      marketplaceIds.includes(draft.marketplace as (typeof marketplaceIds)[number]))
  )
}

function isActiveOutputFolder(value: unknown): value is string {
  if (typeof value !== 'string' || !activeOutputRoot) return false
  return resolve(value).toLocaleLowerCase() === resolve(activeOutputRoot).toLocaleLowerCase()
}

function isInsideActiveOutput(value: unknown): value is string {
  if (typeof value !== 'string' || !activeOutputRoot) return false
  const root = resolve(activeOutputRoot).toLocaleLowerCase()
  const candidate = resolve(value).toLocaleLowerCase()
  return candidate.startsWith(`${root}${sep}`)
}

function createProgressReporter(
  event: IpcMainInvokeEvent,
  asset: AssetRecord
): (stage: ProcessStage, percent: number, message: string, attempt?: number) => void {
  const startedAt = Date.now()
  const jobId = `${asset.id}-${startedAt.toString(36)}`
  let currentAttempt = 1

  return (stage, percent, message, attempt = currentAttempt): void => {
    currentAttempt = attempt
    if (event.sender.isDestroyed()) return
    const progress: ProcessProgressEvent = {
      jobId,
      assetId: asset.id,
      fileName: asset.name,
      stage,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      message,
      timestamp: new Date().toISOString(),
      elapsedMs: Date.now() - startedAt,
      attempt
    }
    event.sender.send('metadata:progress', progress)
  }
}

async function generateDraft(
  asset: AssetRecord,
  emitProgress: ReturnType<typeof createProgressReporter>
): Promise<MetadataDraft> {
  emitProgress('queued', 0, 'File masuk antrean pemrosesan.')
  const generated = await generateWithAiProvider(asset, await getSettings(), (update) => {
    emitProgress(update.stage, Math.min(update.percent, 84), update.message, update.attempt)
  })
  emitProgress('saving', 86, 'Menyimpan metadata ke penyimpanan lokal.')
  return saveDraft(generated)
}

async function saveFailedDraft(asset: AssetRecord, message: string): Promise<MetadataDraft> {
  const settings = await getSettings()
  return saveDraft({
    assetId: asset.id,
    filePath: asset.path,
    title: '',
    description: '',
    keywords: [],
    status: 'error',
    provider: null,
    marketplace: settings.marketplace,
    updatedAt: new Date().toISOString(),
    error: message
  })
}

function failedOutput(asset: AssetRecord, message: string): OutputAssetResult {
  return {
    assetId: asset.id,
    sourcePath: asset.path,
    outputPath: null,
    status: 'failed',
    verified: false,
    metadataFormat: null,
    message,
    warnings: []
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('app:info', () => ({
    appName: app.getName(),
    appVersion: app.getVersion(),
    electronVersion: process.versions.electron,
    nodeVersion: process.versions.node
  }))

  ipcMain.handle('assets:pick-and-scan', async (): Promise<ScanResult> => {
    const selection = await dialog.showOpenDialog({
      title: 'Pilih folder media',
      properties: ['openDirectory'],
      buttonLabel: 'Gunakan folder ini'
    })

    if (selection.canceled || selection.filePaths.length === 0) {
      return {
        canceled: true,
        folder: null,
        assets: [],
        unsupportedCount: 0,
        truncated: false,
        errors: []
      }
    }

    activeLibraryRoot = await fs.realpath(selection.filePaths[0])
    activeOutputRoot = null
    const result = await scanFolder(activeLibraryRoot)
    return { canceled: false, folder: activeLibraryRoot, ...result }
  })

  ipcMain.handle('assets:create-thumbnail', async (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !isInsideActiveLibrary(filePath)) {
      return { dataUrl: null, error: 'File berada di luar library aktif.' }
    }
    return createAssetPreview(filePath)
  })

  ipcMain.handle('settings:get', () => getSettings())
  ipcMain.handle('settings:save', (_event, settings: StudioSettings) => saveSettings(settings))
  ipcMain.handle('ai:test', (_event, settings: StudioSettings) => testAiProvider(settings))
  ipcMain.handle('gemini:keys', () => getGeminiKeySummaries())
  ipcMain.handle('gemini:add-key', (_event, apiKey: unknown) => {
    if (typeof apiKey !== 'string') throw new Error('Gemini API key tidak valid.')
    return addGeminiKey(apiKey)
  })
  ipcMain.handle('gemini:remove-key', (_event, keyId: unknown) => {
    if (typeof keyId !== 'string' || !/^[a-f0-9]{16}$/.test(keyId)) {
      throw new Error('Identitas Gemini API key tidak valid.')
    }
    return removeGeminiKey(keyId)
  })

  ipcMain.handle('metadata:get-drafts', (_event, assetIds: unknown) => {
    const ids = Array.isArray(assetIds)
      ? assetIds.filter((id): id is string => typeof id === 'string').slice(0, MAX_SCANNED_FILES)
      : []
    return getDrafts(ids)
  })

  ipcMain.handle('metadata:save-draft', (_event, draft: unknown) => {
    if (!isValidDraft(draft)) throw new Error('Draft metadata tidak valid.')
    return saveDraft(draft)
  })

  ipcMain.handle('metadata:generate', async (event, asset: unknown) => {
    if (!isValidAsset(asset)) throw new Error('Asset tidak valid atau berada di luar library.')
    const emitProgress = createProgressReporter(event, asset)
    try {
      const saved = await generateDraft(asset, emitProgress)
      emitProgress('completed', 100, 'Metadata berhasil dibuat dan disimpan.')
      return saved
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Metadata gagal dibuat.'
      const failedDraft = await saveFailedDraft(asset, message)
      emitProgress('failed', 100, message)
      return failedDraft
    }
  })

  ipcMain.handle('output:pick-folder', async () => {
    if (!activeLibraryRoot) throw new Error('Pilih folder sumber terlebih dahulu.')
    const selection = await dialog.showOpenDialog({
      title: 'Pilih folder output metadata',
      properties: ['openDirectory', 'createDirectory'],
      buttonLabel: 'Gunakan sebagai output'
    })

    if (selection.canceled || selection.filePaths.length === 0) {
      return { canceled: true, folder: null, createdSubfolder: false }
    }

    const prepared = await prepareOutputFolder(selection.filePaths[0], activeLibraryRoot)
    activeOutputRoot = prepared.folder
    return { canceled: false, ...prepared }
  })

  ipcMain.handle(
    'metadata:process-to-output',
    async (event, asset: unknown, outputFolder: unknown): Promise<ProcessAssetResult> => {
      if (!isValidAsset(asset)) throw new Error('Asset tidak valid atau berada di luar library.')
      if (!activeLibraryRoot || !isActiveOutputFolder(outputFolder)) {
        throw new Error('Folder output tidak valid atau belum dipilih.')
      }

      const emitProgress = createProgressReporter(event, asset)
      let draft: MetadataDraft
      try {
        draft = await generateDraft(asset, emitProgress)
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Metadata gagal dibuat.'
        draft = await saveFailedDraft(asset, message)
        emitProgress('failed', 100, message)
        return { draft, output: failedOutput(asset, message) }
      }

      const output = await writeMetadataCopy(
        asset,
        draft,
        activeLibraryRoot,
        outputFolder,
        (progress) => emitProgress(progress.stage, progress.percent, progress.message)
      )
      emitProgress(output.status === 'embedded' ? 'completed' : 'failed', 100, output.message)
      return { draft, output }
    }
  )

  ipcMain.handle(
    'metadata:write-output',
    async (event, asset: unknown, draft: unknown, outputFolder: unknown) => {
      if (!isValidAsset(asset)) throw new Error('Asset tidak valid atau berada di luar library.')
      const settings = await getSettings()
      if (
        !isValidDraft(draft) ||
        draft.assetId !== asset.id ||
        draft.filePath !== asset.path ||
        draft.status !== 'generated' ||
        draft.marketplace !== settings.marketplace
      ) {
        throw new Error('Metadata belum dibuat untuk marketplace yang sedang dipilih.')
      }
      if (!activeLibraryRoot || !isActiveOutputFolder(outputFolder)) {
        throw new Error('Folder output tidak valid atau belum dipilih.')
      }

      const emitProgress = createProgressReporter(event, asset)
      emitProgress('queued', 0, 'Metadata sudah tersedia; menyiapkan file output.')
      const output = await writeMetadataCopy(
        asset,
        draft,
        activeLibraryRoot,
        outputFolder,
        (progress) => emitProgress(progress.stage, progress.percent, progress.message)
      )
      emitProgress(output.status === 'embedded' ? 'completed' : 'failed', 100, output.message)
      return output
    }
  )

  ipcMain.handle(
    'output:open-folder',
    async (_event, outputFolder: unknown, revealPath: unknown): Promise<void> => {
      if (!isActiveOutputFolder(outputFolder)) throw new Error('Folder output tidak valid.')

      if (isInsideActiveOutput(revealPath)) {
        try {
          const stats = await fs.stat(revealPath)
          if (stats.isFile()) {
            shell.showItemInFolder(revealPath)
            return
          }
        } catch {
          // Fall back to opening the output directory itself.
        }
      }

      const openError = await shell.openPath(outputFolder)
      if (openError) throw new Error(`Folder output gagal dibuka: ${openError}`)
    }
  )

  ipcMain.handle('metadata:export', (_event, format: ExportFormat, items: ExportItem[]) => {
    if (!['csv', 'json'].includes(format) || !Array.isArray(items)) {
      throw new Error('Permintaan export tidak valid.')
    }
    const safeItems = items
      .filter((item) => item && typeof item.fileName === 'string' && isValidDraft(item.draft))
      .slice(0, MAX_SCANNED_FILES)
    return exportMetadata(format, safeItems)
  })
}

app.whenReady().then(() => {
  electronApp.setAppUserModelId('com.localmetadatastudio.app')

  app.on('browser-window-created', (_, window) => {
    optimizer.watchWindowShortcuts(window)
  })

  registerIpcHandlers()
  registerUpdaterIpc()
  createWindow()
  startAutomaticUpdateChecks()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
