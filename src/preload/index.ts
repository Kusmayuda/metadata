import { contextBridge, ipcRenderer } from 'electron'
import type { AppUpdateStatus, MetadataStudioApi, ProcessProgressEvent } from '../shared/assets'

const metadataStudioApi: MetadataStudioApi = {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  getUpdateStatus: () => ipcRenderer.invoke('app:update-status'),
  checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('app:download-update'),
  installUpdate: () => ipcRenderer.invoke('app:install-update'),
  onUpdateStatus: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, status: AppUpdateStatus): void => {
      callback(status)
    }
    ipcRenderer.on('app:update-status-changed', listener)
    return () => ipcRenderer.removeListener('app:update-status-changed', listener)
  },
  pickAndScanFolder: () => ipcRenderer.invoke('assets:pick-and-scan'),
  createThumbnail: (filePath) => ipcRenderer.invoke('assets:create-thumbnail', filePath),
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  testAiProvider: (settings) => ipcRenderer.invoke('ai:test', settings),
  getGeminiKeys: () => ipcRenderer.invoke('gemini:keys'),
  addGeminiKey: (apiKey) => ipcRenderer.invoke('gemini:add-key', apiKey),
  removeGeminiKey: (keyId) => ipcRenderer.invoke('gemini:remove-key', keyId),
  getDrafts: (assetIds) => ipcRenderer.invoke('metadata:get-drafts', assetIds),
  saveDraft: (draft) => ipcRenderer.invoke('metadata:save-draft', draft),
  generateMetadata: (asset) => ipcRenderer.invoke('metadata:generate', asset),
  pickOutputFolder: () => ipcRenderer.invoke('output:pick-folder'),
  processAssetToOutput: (asset, outputFolder) =>
    ipcRenderer.invoke('metadata:process-to-output', asset, outputFolder),
  writeMetadataOutput: (asset, draft, outputFolder) =>
    ipcRenderer.invoke('metadata:write-output', asset, draft, outputFolder),
  openOutputFolder: (outputFolder, revealPath) =>
    ipcRenderer.invoke('output:open-folder', outputFolder, revealPath),
  onProcessProgress: (callback) => {
    const listener = (_event: Electron.IpcRendererEvent, progress: ProcessProgressEvent): void => {
      callback(progress)
    }
    ipcRenderer.on('metadata:progress', listener)
    return () => ipcRenderer.removeListener('metadata:progress', listener)
  },
  exportMetadata: (format, items) => ipcRenderer.invoke('metadata:export', format, items)
}

if (!process.contextIsolated) {
  throw new Error('Local Metadata Studio requires Electron context isolation.')
}

contextBridge.exposeInMainWorld('metadataStudio', metadataStudioApi)
