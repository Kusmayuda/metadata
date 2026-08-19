export const assetKinds = ['image', 'video', 'vector'] as const
export const MAX_KEYWORDS_PER_ASSET = 49

export type AssetKind = (typeof assetKinds)[number]

export interface AssetRecord {
  id: string
  path: string
  relativePath: string
  name: string
  extension: string
  kind: AssetKind
  size: number
  modifiedAt: string
}

export interface ScanError {
  path: string
  message: string
}

export interface ScanResult {
  canceled: boolean
  folder: string | null
  assets: AssetRecord[]
  unsupportedCount: number
  truncated: boolean
  errors: ScanError[]
}

export interface AppInfo {
  appName: string
  appVersion: string
  electronVersion: string
  nodeVersion: string
}

export type AppUpdatePhase =
  | 'idle'
  | 'checking'
  | 'available'
  | 'downloading'
  | 'downloaded'
  | 'up-to-date'
  | 'error'
  | 'unsupported'

export interface AppUpdateStatus {
  phase: AppUpdatePhase
  version: string | null
  percent: number | null
  message: string
}

export type MetadataStatus = 'unprocessed' | 'generated' | 'error'

export const aiProviders = ['ollama', 'gemini'] as const
export type AiProvider = (typeof aiProviders)[number]

export const geminiModels = ['gemini-2.5-flash', 'gemini-2.5-flash-lite'] as const
export type GeminiModel = (typeof geminiModels)[number]

export const marketplaceIds = [
  'adobe-stock',
  'shutterstock',
  'miricanvas',
  'freepik',
  'vecteezy',
  'depositphotos'
] as const
export type MarketplaceId = (typeof marketplaceIds)[number]

export type ProcessStage =
  | 'queued'
  | 'previewing'
  | 'requesting'
  | 'generating'
  | 'parsing'
  | 'retrying'
  | 'saving'
  | 'copying'
  | 'embedding'
  | 'verifying'
  | 'completed'
  | 'failed'

export interface ProcessProgressEvent {
  jobId: string
  assetId: string
  fileName: string
  stage: ProcessStage
  percent: number
  message: string
  timestamp: string
  elapsedMs: number
  attempt: number
}

export interface AssetPreview {
  dataUrl: string | null
  error: string | null
}

export interface MetadataDraft {
  assetId: string
  filePath: string
  title: string
  description: string
  keywords: string[]
  status: MetadataStatus
  provider: string | null
  marketplace: MarketplaceId | null
  updatedAt: string
  error: string | null
}

export interface StudioSettings {
  aiProvider: AiProvider
  marketplace: MarketplaceId
  ollamaUrl: string
  ollamaModel: string
  geminiModel: GeminiModel
  metadataLanguage: 'en' | 'id'
  keywordCount: number
}

export interface GeminiKeySummary {
  id: string
  label: string
}

export interface ConnectionResult {
  ok: boolean
  message: string
  models: string[]
}

export interface OutputFolderResult {
  canceled: boolean
  folder: string | null
  createdSubfolder: boolean
}

export type OutputMetadataStatus = 'embedded' | 'failed'

export interface OutputAssetResult {
  assetId: string
  sourcePath: string
  outputPath: string | null
  status: OutputMetadataStatus
  verified: boolean
  metadataFormat: 'XMP' | 'XMP+IPTC' | null
  message: string
  warnings: string[]
}

export interface ProcessAssetResult {
  draft: MetadataDraft
  output: OutputAssetResult
}

export type ExportFormat = 'csv' | 'json'

export interface ExportItem {
  fileName: string
  relativePath: string
  draft: MetadataDraft
}

export interface ExportResult {
  canceled: boolean
  filePath: string | null
  count: number
}

export interface MetadataStudioApi {
  getAppInfo: () => Promise<AppInfo>
  getUpdateStatus: () => Promise<AppUpdateStatus>
  checkForUpdates: () => Promise<AppUpdateStatus>
  downloadUpdate: () => Promise<AppUpdateStatus>
  installUpdate: () => Promise<void>
  onUpdateStatus: (callback: (status: AppUpdateStatus) => void) => () => void
  pickAndScanFolder: () => Promise<ScanResult>
  createThumbnail: (filePath: string) => Promise<AssetPreview>
  getSettings: () => Promise<StudioSettings>
  saveSettings: (settings: StudioSettings) => Promise<StudioSettings>
  testAiProvider: (settings: StudioSettings) => Promise<ConnectionResult>
  getGeminiKeys: () => Promise<GeminiKeySummary[]>
  addGeminiKey: (apiKey: string) => Promise<GeminiKeySummary[]>
  removeGeminiKey: (keyId: string) => Promise<GeminiKeySummary[]>
  getDrafts: (assetIds: string[]) => Promise<Record<string, MetadataDraft>>
  saveDraft: (draft: MetadataDraft) => Promise<MetadataDraft>
  generateMetadata: (asset: AssetRecord) => Promise<MetadataDraft>
  pickOutputFolder: () => Promise<OutputFolderResult>
  processAssetToOutput: (asset: AssetRecord, outputFolder: string) => Promise<ProcessAssetResult>
  writeMetadataOutput: (
    asset: AssetRecord,
    draft: MetadataDraft,
    outputFolder: string
  ) => Promise<OutputAssetResult>
  openOutputFolder: (outputFolder: string, revealPath?: string | null) => Promise<void>
  onProcessProgress: (callback: (event: ProcessProgressEvent) => void) => () => void
  exportMetadata: (format: ExportFormat, items: ExportItem[]) => Promise<ExportResult>
}
