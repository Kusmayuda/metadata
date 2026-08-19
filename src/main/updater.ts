import { app, BrowserWindow, ipcMain } from 'electron'
import { autoUpdater } from 'electron-updater'
import type { AppUpdateStatus } from '../shared/assets'

const AUTO_CHECK_DELAY_MS = 8_000
const AUTO_CHECK_INTERVAL_MS = 6 * 60 * 60 * 1_000

let status: AppUpdateStatus = {
  phase: app.isPackaged ? 'idle' : 'unsupported',
  version: null,
  percent: null,
  message: app.isPackaged
    ? 'Pembaruan belum diperiksa.'
    : 'Pembaruan otomatis tersedia pada aplikasi yang sudah diinstal.'
}
let checking = false
let downloading = false
let listenersRegistered = false
let periodicCheck: NodeJS.Timeout | null = null
let delayedCheck: NodeJS.Timeout | null = null

function publish(next: AppUpdateStatus): AppUpdateStatus {
  status = next
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) window.webContents.send('app:update-status-changed', status)
  }
  return status
}

function errorMessage(error: unknown): string {
  const detail = error instanceof Error ? error.message : String(error)
  if (/404|latest\.yml|No published versions/i.test(detail)) {
    return 'Belum ada rilis pembaruan yang dipublikasikan di GitHub.'
  }
  return `Pembaruan gagal diperiksa: ${detail}`
}

async function checkForUpdates(): Promise<AppUpdateStatus> {
  if (!app.isPackaged) return status
  if (checking || downloading) return status

  checking = true
  publish({ phase: 'checking', version: null, percent: null, message: 'Memeriksa pembaruan…' })
  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    publish({ phase: 'error', version: null, percent: null, message: errorMessage(error) })
  } finally {
    checking = false
  }
  return status
}

async function downloadUpdate(): Promise<AppUpdateStatus> {
  if (!app.isPackaged || downloading || status.phase !== 'available') return status

  downloading = true
  publish({
    phase: 'downloading',
    version: status.version,
    percent: 0,
    message: 'Mengunduh pembaruan…'
  })
  try {
    await autoUpdater.downloadUpdate()
  } catch (error) {
    publish({
      phase: 'error',
      version: status.version,
      percent: null,
      message: errorMessage(error)
    })
  } finally {
    downloading = false
  }
  return status
}

function registerUpdaterEvents(): void {
  if (listenersRegistered) return
  listenersRegistered = true

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false

  autoUpdater.on('checking-for-update', () => {
    publish({ phase: 'checking', version: null, percent: null, message: 'Memeriksa pembaruan…' })
  })
  autoUpdater.on('update-available', (info) => {
    publish({
      phase: 'available',
      version: info.version,
      percent: null,
      message: `Versi ${info.version} tersedia dan siap diunduh.`
    })
  })
  autoUpdater.on('update-not-available', () => {
    publish({
      phase: 'up-to-date',
      version: app.getVersion(),
      percent: null,
      message: 'Aplikasi sudah menggunakan versi terbaru.'
    })
  })
  autoUpdater.on('download-progress', (progress) => {
    publish({
      phase: 'downloading',
      version: status.version,
      percent: Math.max(0, Math.min(100, Math.round(progress.percent))),
      message: `Mengunduh pembaruan ${Math.round(progress.percent)}%…`
    })
  })
  autoUpdater.on('update-downloaded', (event) => {
    downloading = false
    publish({
      phase: 'downloaded',
      version: event.version,
      percent: 100,
      message: `Versi ${event.version} siap dipasang. Mulai ulang aplikasi untuk menyelesaikan update.`
    })
  })
  autoUpdater.on('error', (error) => {
    checking = false
    downloading = false
    publish({
      phase: 'error',
      version: status.version,
      percent: null,
      message: errorMessage(error)
    })
  })
}

export function registerUpdaterIpc(): void {
  registerUpdaterEvents()
  ipcMain.handle('app:update-status', () => status)
  ipcMain.handle('app:check-for-updates', () => checkForUpdates())
  ipcMain.handle('app:download-update', () => downloadUpdate())
  ipcMain.handle('app:install-update', () => {
    if (!app.isPackaged || status.phase !== 'downloaded') {
      throw new Error('Pembaruan belum selesai diunduh.')
    }
    setImmediate(() => autoUpdater.quitAndInstall(false, true))
  })
}

export function startAutomaticUpdateChecks(): void {
  if (!app.isPackaged || periodicCheck || delayedCheck) return
  delayedCheck = setTimeout(() => {
    delayedCheck = null
    void checkForUpdates()
  }, AUTO_CHECK_DELAY_MS)
  periodicCheck = setInterval(() => void checkForUpdates(), AUTO_CHECK_INTERVAL_MS)
}
