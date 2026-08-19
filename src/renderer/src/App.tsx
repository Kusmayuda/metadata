import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileOutput,
  Files,
  FolderOpen,
  FolderOutput,
  HardDrive,
  Image as ImageIcon,
  Library,
  LoaderCircle,
  Search,
  Settings,
  Sparkles,
  Workflow
} from 'lucide-react'
import type {
  AppInfo,
  AppUpdateStatus,
  AssetKind,
  AssetRecord,
  ConnectionResult,
  ExportFormat,
  GeminiKeySummary,
  MarketplaceId,
  MetadataDraft,
  OutputAssetResult,
  ProcessProgressEvent,
  ScanResult,
  StudioSettings
} from '@shared/assets'
import { getMarketplaceProfile } from '@shared/marketplaces'
import AssetTable from './components/AssetTable'
import CompletionDialog from './components/CompletionDialog'
import type { BatchCompletionSummary } from './components/CompletionDialog'
import ExportPage from './components/ExportPage'
import Inspector from './components/Inspector'
import ProcessLogPanel from './components/ProcessLogPanel'
import ProcessingPage from './components/ProcessingPage'
import SettingsPage from './components/SettingsPage'
import UpdateBanner from './components/UpdateBanner'

type AppSection = 'library' | 'processing' | 'export' | 'settings'

interface LoadedLibrary {
  scan: ScanResult
  drafts: Record<string, MetadataDraft>
}

interface BatchProgress {
  current: number
  total: number
  name: string
  succeeded: number
  failed: number
}

const PAGE_SIZE = 200
const defaultSettings: StudioSettings = {
  aiProvider: 'ollama',
  marketplace: 'adobe-stock',
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: 'qwen3-vl:2b',
  geminiModel: 'gemini-2.5-flash',
  metadataLanguage: 'en',
  keywordCount: 35
}

const defaultUpdateStatus: AppUpdateStatus = {
  phase: 'idle',
  version: null,
  percent: null,
  message: 'Pembaruan belum diperiksa.'
}

const kindLabels: Record<AssetKind | 'all', string> = {
  all: 'Semua format',
  image: 'Gambar',
  video: 'Video',
  vector: 'Vector'
}

const sectionTitles: Record<AppSection, { eyebrow: string; title: string }> = {
  library: { eyebrow: 'MEDIA LIBRARY', title: 'Asset workspace' },
  processing: { eyebrow: 'AI PROCESSING', title: 'Generate metadata' },
  export: { eyebrow: 'EXPORT', title: 'Export metadata' },
  settings: { eyebrow: 'SETTINGS', title: 'AI & marketplace' }
}

function App(): React.JSX.Element {
  const [activeSection, setActiveSection] = useState<AppSection>('library')
  const [scan, setScan] = useState<ScanResult | null>(null)
  const [drafts, setDrafts] = useState<Record<string, MetadataDraft>>({})
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<AssetKind | 'all'>('all')
  const [page, setPage] = useState(1)
  const [isScanning, setIsScanning] = useState(false)
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set())
  const [processLogs, setProcessLogs] = useState<ProcessProgressEvent[]>([])
  const [batchProgress, setBatchProgress] = useState<BatchProgress | null>(null)
  const [outputFolder, setOutputFolder] = useState<string | null>(null)
  const [outputResults, setOutputResults] = useState<Record<string, OutputAssetResult>>({})
  const [batchCompletion, setBatchCompletion] = useState<BatchCompletionSummary | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null)
  const [updateStatus, setUpdateStatus] = useState<AppUpdateStatus>(defaultUpdateStatus)
  const [settings, setSettings] = useState<StudioSettings>(defaultSettings)
  const [connection, setConnection] = useState<ConnectionResult | null>(null)
  const [geminiKeys, setGeminiKeys] = useState<GeminiKeySummary[]>([])
  const [isManagingKeys, setIsManagingKeys] = useState(false)
  const [isSavingSettings, setIsSavingSettings] = useState(false)
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const [exportMessage, setExportMessage] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([
      window.metadataStudio.getAppInfo(),
      window.metadataStudio.getSettings(),
      window.metadataStudio.getGeminiKeys(),
      window.metadataStudio.getUpdateStatus()
    ])
      .then(([info, storedSettings, storedGeminiKeys, storedUpdateStatus]) => {
        setAppInfo(info)
        setSettings(storedSettings)
        setGeminiKeys(storedGeminiKeys)
        setUpdateStatus(storedUpdateStatus)
      })
      .catch((startupError) => {
        setError(
          startupError instanceof Error
            ? startupError.message
            : 'Aplikasi gagal memuat pengaturan awal.'
        )
      })
  }, [])

  useEffect(
    () =>
      window.metadataStudio.onProcessProgress((progress) => {
        setProcessLogs((current) => [...current.slice(-299), progress])
      }),
    []
  )

  useEffect(() => window.metadataStudio.onUpdateStatus(setUpdateStatus), [])

  const filteredAssets = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()
    return (scan?.assets ?? []).filter((asset) => {
      const matchesKind = kind === 'all' || asset.kind === kind
      const matchesQuery =
        normalizedQuery.length === 0 ||
        asset.name.toLocaleLowerCase().includes(normalizedQuery) ||
        asset.relativePath.toLocaleLowerCase().includes(normalizedQuery)
      return matchesKind && matchesQuery
    })
  }, [kind, query, scan])

  const pageCount = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const pagedAssets = filteredAssets.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const selectedAsset = scan?.assets.find((asset) => asset.id === selectedId) ?? null
  const selectedDraft = selectedId ? (drafts[selectedId] ?? null) : null
  const isBatchProcessing = batchProgress !== null

  const checkForUpdates = async (): Promise<void> => {
    try {
      setUpdateStatus(await window.metadataStudio.checkForUpdates())
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Update gagal diperiksa.')
    }
  }

  const downloadUpdate = async (): Promise<void> => {
    try {
      setUpdateStatus(await window.metadataStudio.downloadUpdate())
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Update gagal diunduh.')
    }
  }

  const installUpdate = async (): Promise<void> => {
    try {
      await window.metadataStudio.installUpdate()
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : 'Update gagal dipasang.')
    }
  }
  const progressByAsset = useMemo(() => {
    const progress: Record<string, ProcessProgressEvent> = {}
    for (const event of processLogs) progress[event.assetId] = event
    return progress
  }, [processLogs])

  const totals = useMemo(() => {
    const summary: Record<AssetKind, number> = { image: 0, video: 0, vector: 0 }
    for (const asset of scan?.assets ?? []) summary[asset.kind] += 1
    return summary
  }, [scan])

  const pickSourceFolder = async (openLibrary = true): Promise<LoadedLibrary | null> => {
    setIsScanning(true)
    setError(null)
    try {
      const result = await window.metadataStudio.pickAndScanFolder()
      if (!result.canceled) {
        const storedDrafts = await window.metadataStudio.getDrafts(
          result.assets.map((asset) => asset.id)
        )
        setScan(result)
        setDrafts(storedDrafts)
        setProcessLogs([])
        setOutputFolder(null)
        setOutputResults({})
        setBatchCompletion(null)
        setSelectedId(result.assets[0]?.id ?? null)
        setPage(1)
        if (openLibrary) setActiveSection('library')
        return { scan: result, drafts: storedDrafts }
      }
    } catch (scanError) {
      setError(scanError instanceof Error ? scanError.message : 'Folder gagal dipindai.')
    } finally {
      setIsScanning(false)
    }
    return null
  }

  const selectFolder = async (): Promise<void> => {
    await pickSourceFolder(true)
  }

  const updateDraft = (draft: MetadataDraft): void => {
    setDrafts((current) => ({ ...current, [draft.assetId]: draft }))
  }

  const saveMetadataDraft = async (draft: MetadataDraft): Promise<void> => {
    try {
      const saved = await window.metadataStudio.saveDraft(draft)
      updateDraft(saved)
      setError(null)
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Metadata gagal disimpan.')
    }
  }

  const generateAsset = async (asset: AssetRecord): Promise<MetadataDraft> => {
    setGeneratingIds((current) => new Set(current).add(asset.id))
    try {
      const activeSettings = await window.metadataStudio.saveSettings(settings)
      setSettings(activeSettings)
      const generated = await window.metadataStudio.generateMetadata(asset)
      updateDraft(generated)
      if (generated.status === 'error') setError(generated.error)
      return generated
    } finally {
      setGeneratingIds((current) => {
        const next = new Set(current)
        next.delete(asset.id)
        return next
      })
    }
  }

  const testConnection = async (
    activeSettings: StudioSettings = settings
  ): Promise<ConnectionResult> => {
    setIsTestingConnection(true)
    try {
      const result = await window.metadataStudio.testAiProvider(activeSettings)
      setConnection(result)
      return result
    } finally {
      setIsTestingConnection(false)
    }
  }

  const saveStudioSettings = async (): Promise<void> => {
    setIsSavingSettings(true)
    try {
      const saved = await window.metadataStudio.saveSettings(settings)
      setSettings(saved)
      setError(null)
    } catch (settingsError) {
      setError(
        settingsError instanceof Error ? settingsError.message : 'Pengaturan gagal disimpan.'
      )
    } finally {
      setIsSavingSettings(false)
    }
  }

  const addGeminiKey = async (apiKey: string): Promise<boolean> => {
    setIsManagingKeys(true)
    try {
      const updatedKeys = await window.metadataStudio.addGeminiKey(apiKey)
      setGeminiKeys(updatedKeys)
      setConnection(null)
      setError(null)
      return true
    } catch (keyError) {
      setError(keyError instanceof Error ? keyError.message : 'Gemini API key gagal disimpan.')
      return false
    } finally {
      setIsManagingKeys(false)
    }
  }

  const removeGeminiKey = async (keyId: string): Promise<void> => {
    setIsManagingKeys(true)
    try {
      const updatedKeys = await window.metadataStudio.removeGeminiKey(keyId)
      setGeminiKeys(updatedKeys)
      setConnection(null)
      setError(null)
    } catch (keyError) {
      setError(keyError instanceof Error ? keyError.message : 'Gemini API key gagal dihapus.')
    } finally {
      setIsManagingKeys(false)
    }
  }

  const processBatch = async (
    sourceScan: ScanResult,
    initialDrafts: Record<string, MetadataDraft>,
    destination: string,
    activeSettings: StudioSettings
  ): Promise<void> => {
    if (sourceScan.assets.length === 0) return
    setError(null)
    setBatchCompletion(null)
    const needsAi = sourceScan.assets.some(
      (asset) =>
        initialDrafts[asset.id]?.status !== 'generated' ||
        initialDrafts[asset.id]?.marketplace !== activeSettings.marketplace
    )
    if (needsAi) {
      const result = await testConnection(activeSettings)
      const modelReady =
        activeSettings.aiProvider === 'gemini' ||
        result.models.some(
          (model) =>
            model === activeSettings.ollamaModel ||
            model.startsWith(`${activeSettings.ollamaModel}:`)
        )
      if (!result.ok || !modelReady) {
        setError(result.message)
        setActiveSection('settings')
        return
      }
    }

    let currentDrafts = { ...initialDrafts }
    let succeeded = 0
    let failed = 0
    let firstOutputPath: string | null = null
    setBatchProgress({
      current: 0,
      total: sourceScan.assets.length,
      name: sourceScan.assets[0].name,
      succeeded,
      failed
    })

    for (let index = 0; index < sourceScan.assets.length; index += 1) {
      const asset = sourceScan.assets[index]
      setBatchProgress({
        current: index,
        total: sourceScan.assets.length,
        name: asset.name,
        succeeded,
        failed
      })
      setGeneratingIds((current) => new Set(current).add(asset.id))

      try {
        const existingDraft = currentDrafts[asset.id]
        let output: OutputAssetResult
        if (
          existingDraft?.status === 'generated' &&
          existingDraft.marketplace === activeSettings.marketplace
        ) {
          output = await window.metadataStudio.writeMetadataOutput(
            asset,
            existingDraft,
            destination
          )
        } else {
          const processed = await window.metadataStudio.processAssetToOutput(asset, destination)
          currentDrafts = { ...currentDrafts, [asset.id]: processed.draft }
          updateDraft(processed.draft)
          output = processed.output
        }

        setOutputResults((current) => ({ ...current, [asset.id]: output }))
        if (output.status === 'embedded') {
          succeeded += 1
          if (!firstOutputPath && output.outputPath) firstOutputPath = output.outputPath
        } else failed += 1
      } catch (batchError) {
        failed += 1
        const message =
          batchError instanceof Error ? batchError.message : 'File gagal diproses ke output.'
        setOutputResults((current) => ({
          ...current,
          [asset.id]: {
            assetId: asset.id,
            sourcePath: asset.path,
            outputPath: null,
            status: 'failed',
            verified: false,
            metadataFormat: null,
            message,
            warnings: []
          }
        }))
      } finally {
        setGeneratingIds((current) => {
          const next = new Set(current)
          next.delete(asset.id)
          return next
        })
      }

      setBatchProgress({
        current: index + 1,
        total: sourceScan.assets.length,
        name: asset.name,
        succeeded,
        failed
      })
    }
    setBatchProgress(null)
    setBatchCompletion({
      total: sourceScan.assets.length,
      succeeded,
      failed,
      outputFolder: destination,
      revealPath: firstOutputPath
    })
    if (failed > 0) {
      setError(`${failed} file gagal, tetapi antrean tetap selesai. Periksa log untuk detailnya.`)
    }
  }

  const startAutomaticWorkflow = async (): Promise<void> => {
    setActiveSection('processing')
    const loaded = scan ? { scan, drafts } : await pickSourceFolder(false)
    if (!loaded || loaded.scan.assets.length === 0) {
      if (loaded) setError('Folder sumber tidak berisi format media yang didukung.')
      return
    }

    try {
      const activeSettings = await window.metadataStudio.saveSettings(settings)
      setSettings(activeSettings)
      const destination = await window.metadataStudio.pickOutputFolder()
      if (destination.canceled || !destination.folder) return
      setOutputFolder(destination.folder)
      setOutputResults({})
      setBatchCompletion(null)
      await processBatch(loaded.scan, loaded.drafts, destination.folder, activeSettings)
    } catch (outputError) {
      setError(
        outputError instanceof Error ? outputError.message : 'Folder output gagal disiapkan.'
      )
    }
  }

  const openOutputFolder = async (revealPath?: string | null): Promise<void> => {
    if (!outputFolder) return
    try {
      const firstCompletedFile =
        revealPath ??
        Object.values(outputResults).find(
          (result) => result.status === 'embedded' && result.outputPath
        )?.outputPath ??
        null
      await window.metadataStudio.openOutputFolder(outputFolder, firstCompletedFile)
    } catch (openError) {
      setError(openError instanceof Error ? openError.message : 'Folder output gagal dibuka.')
    }
  }

  const exportDrafts = async (format: ExportFormat): Promise<void> => {
    if (!scan) return
    setIsExporting(true)
    setExportMessage(null)
    try {
      const items = scan.assets.flatMap((asset) => {
        const draft = drafts[asset.id]
        return draft ? [{ fileName: asset.name, relativePath: asset.relativePath, draft }] : []
      })
      const result = await window.metadataStudio.exportMetadata(format, items)
      if (!result.canceled) {
        setExportMessage(`${result.count} metadata disimpan ke ${result.filePath}`)
      }
    } catch (exportError) {
      setError(exportError instanceof Error ? exportError.message : 'Export gagal.')
    } finally {
      setIsExporting(false)
    }
  }

  const libraryContent = !scan ? (
    <section className="empty-state" aria-labelledby="empty-title">
      <div className="empty-icon">
        <Files size={28} />
      </div>
      <p className="eyebrow">LANGKAH PERTAMA</p>
      <h2 id="empty-title">Hubungkan folder media</h2>
      <p>
        Pilih sumber dan output. Semua file diproses berurutan; file sumber tidak pernah diubah.
      </p>
      <div className="empty-actions">
        <button
          className="primary-button"
          type="button"
          onClick={() => void startAutomaticWorkflow()}
          disabled={isScanning || isBatchProcessing}
        >
          {isScanning ? <LoaderCircle className="spin" size={18} /> : <Workflow size={18} />}
          {isScanning ? 'Memindai folder…' : 'Mulai proses otomatis'}
        </button>
        <button
          className="ghost-button"
          type="button"
          onClick={() => void selectFolder()}
          disabled={isScanning || isBatchProcessing}
        >
          <FolderOpen size={18} /> Buka library saja
        </button>
      </div>
      <div className="format-list" aria-label="Format yang didukung">
        {['JPG', 'PNG', 'WEBP', 'MP4', 'MOV', 'SVG', 'EPS', 'AI'].map((format) => (
          <span key={format}>{format}</span>
        ))}
      </div>
    </section>
  ) : (
    <>
      <section className="stats-grid" aria-label="Ringkasan library">
        <div className="stat-card">
          <span>Total asset</span>
          <strong>{scan.assets.length.toLocaleString('id-ID')}</strong>
          <small>{scan.folder}</small>
        </div>
        <div className="stat-card">
          <span>Gambar</span>
          <strong>{totals.image.toLocaleString('id-ID')}</strong>
          <small>Raster media</small>
        </div>
        <div className="stat-card">
          <span>Video</span>
          <strong>{totals.video.toLocaleString('id-ID')}</strong>
          <small>Memerlukan adapter FFmpeg</small>
        </div>
        <div className="stat-card">
          <span>Vector</span>
          <strong>{totals.vector.toLocaleString('id-ID')}</strong>
          <small>SVG, EPS, dan AI</small>
        </div>
      </section>

      <section className="library-panel">
        <div className="library-toolbar">
          <div className="search-field">
            <Search size={17} aria-hidden="true" />
            <label className="sr-only" htmlFor="asset-search">
              Cari asset
            </label>
            <input
              id="asset-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setPage(1)
              }}
              placeholder="Cari nama atau path…"
            />
          </div>
          <label className="select-field">
            <span className="sr-only">Filter jenis asset</span>
            <select
              value={kind}
              onChange={(event) => {
                setKind(event.target.value as AssetKind | 'all')
                setPage(1)
              }}
            >
              {Object.entries(kindLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <div className="scan-status">
            <CheckCircle2 size={16} />
            {filteredAssets.length.toLocaleString('id-ID')} ditemukan
          </div>
        </div>

        <div className="library-content">
          <div className="asset-list-pane">
            <AssetTable
              assets={pagedAssets}
              drafts={drafts}
              generatingIds={generatingIds}
              progressByAsset={progressByAsset}
              outputResults={outputResults}
              selectedId={selectedId}
              onSelect={setSelectedId}
              marketplace={settings.marketplace}
            />
            <div className="pagination">
              <span>
                Halaman {safePage} dari {pageCount} · Maks. {PAGE_SIZE} baris
              </span>
              <div>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Halaman sebelumnya"
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  disabled={safePage === 1}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  className="icon-button"
                  aria-label="Halaman berikutnya"
                  onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
                  disabled={safePage === pageCount}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
            <ProcessLogPanel events={processLogs} onClear={() => setProcessLogs([])} />
          </div>
          <Inspector
            asset={selectedAsset}
            draft={selectedDraft}
            isGenerating={selectedAsset ? generatingIds.has(selectedAsset.id) : false}
            onChange={updateDraft}
            onSave={saveMetadataDraft}
            onGenerate={async (asset) => {
              await generateAsset(asset)
            }}
            marketplace={settings.marketplace}
          />
        </div>
      </section>

      {(scan.unsupportedCount > 0 || scan.truncated) && (
        <div className="footer-note">
          {scan.unsupportedCount > 0 &&
            `${scan.unsupportedCount} file dengan format lain dilewati.`}
          {scan.truncated && ' Pemindaian dihentikan pada batas aman 10.000 asset.'}
        </div>
      )}
    </>
  )

  const title = sectionTitles[activeSection]

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navigasi utama">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <ImageIcon size={20} strokeWidth={2.2} />
          </div>
          <div>
            <strong>Metadata Studio</strong>
            <span>Local-first workspace</span>
          </div>
        </div>

        <nav className="nav-list">
          <button
            className={`nav-item${activeSection === 'library' ? ' is-active' : ''}`}
            type="button"
            onClick={() => setActiveSection('library')}
          >
            <Library size={18} /> Library{' '}
            <span className="nav-count">{scan?.assets.length ?? 0}</span>
          </button>
          <button
            className={`nav-item${activeSection === 'processing' ? ' is-active' : ''}`}
            type="button"
            onClick={() => setActiveSection('processing')}
          >
            <Sparkles size={18} /> AI Processing
          </button>
          <button
            className={`nav-item${activeSection === 'export' ? ' is-active' : ''}`}
            type="button"
            onClick={() => setActiveSection('export')}
          >
            <FileOutput size={18} /> Export
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            className={`nav-item${activeSection === 'settings' ? ' is-active' : ''}`}
            type="button"
            onClick={() => setActiveSection('settings')}
          >
            <Settings size={18} /> Settings
          </button>
          <div className="runtime-note">
            <HardDrive size={15} />
            <span>Data tetap tersimpan lokal</span>
          </div>
          {appInfo && (
            <small>
              v{appInfo.appVersion} · Electron {appInfo.electronVersion}
            </small>
          )}
        </div>
      </aside>

      <main className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">{title.eyebrow}</p>
            <h1>{title.title}</h1>
          </div>
          <div className="topbar-actions">
            {scan && (
              <button
                className="ghost-button"
                type="button"
                onClick={() => void selectFolder()}
                disabled={isScanning || isBatchProcessing}
              >
                <FolderOpen size={18} /> Ganti sumber
              </button>
            )}
            <button
              className="primary-button"
              type="button"
              onClick={() => void startAutomaticWorkflow()}
              disabled={isScanning || isBatchProcessing}
            >
              {isScanning || isBatchProcessing ? (
                <LoaderCircle className="spin" size={18} />
              ) : (
                <FolderOutput size={18} />
              )}
              {isScanning
                ? 'Memindai sumber…'
                : isBatchProcessing
                  ? 'Batch berjalan…'
                  : scan
                    ? 'Pilih output & proses semua'
                    : 'Mulai otomatis'}
            </button>
          </div>
        </header>

        <UpdateBanner
          status={updateStatus}
          isBatchProcessing={isBatchProcessing}
          onDownload={downloadUpdate}
          onInstall={installUpdate}
        />

        {error && (
          <div className="notice notice-error" role="alert">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={() => setError(null)} aria-label="Tutup pesan">
              ×
            </button>
          </div>
        )}

        {activeSection === 'library' && libraryContent}
        {activeSection === 'processing' && (
          <ProcessingPage
            scan={scan}
            drafts={drafts}
            settings={settings}
            isProcessing={isBatchProcessing}
            progress={batchProgress}
            generatingIds={generatingIds}
            outputFolder={outputFolder}
            outputResults={outputResults}
            processLogs={processLogs}
            onStartAutomatic={startAutomaticWorkflow}
            onOpenOutput={openOutputFolder}
            onOpenSettings={() => setActiveSection('settings')}
            onClearLogs={() => setProcessLogs([])}
            onMarketplaceChange={(marketplace: MarketplaceId) => {
              const profile = getMarketplaceProfile(marketplace)
              setSettings((current) => ({
                ...current,
                marketplace,
                keywordCount: profile.recommendedKeywords,
                metadataLanguage: profile.requiresEnglish ? 'en' : current.metadataLanguage
              }))
              setConnection(null)
              setOutputResults({})
              setBatchCompletion(null)
            }}
          />
        )}
        {activeSection === 'export' && (
          <ExportPage
            scan={scan}
            drafts={drafts}
            isExporting={isExporting}
            message={exportMessage}
            onSelectFolder={selectFolder}
            onExport={exportDrafts}
          />
        )}
        {activeSection === 'settings' && (
          <SettingsPage
            settings={settings}
            appVersion={appInfo?.appVersion ?? null}
            updateStatus={updateStatus}
            connection={connection}
            isSaving={isSavingSettings}
            isTesting={isTestingConnection}
            geminiKeys={geminiKeys}
            isManagingKeys={isManagingKeys}
            onChange={(nextSettings) => {
              setSettings(nextSettings)
              setConnection(null)
            }}
            onSave={saveStudioSettings}
            onTest={async () => {
              await testConnection()
            }}
            onAddGeminiKey={addGeminiKey}
            onRemoveGeminiKey={removeGeminiKey}
            onCheckForUpdates={checkForUpdates}
            onDownloadUpdate={downloadUpdate}
            onInstallUpdate={installUpdate}
            isBatchProcessing={isBatchProcessing}
          />
        )}
      </main>
      {batchCompletion && (
        <CompletionDialog
          summary={batchCompletion}
          onClose={() => setBatchCompletion(null)}
          onOpenOutput={async () => {
            await openOutputFolder(batchCompletion.revealPath)
            setBatchCompletion(null)
          }}
        />
      )}
    </div>
  )
}

export default App
