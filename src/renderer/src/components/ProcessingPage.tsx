import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  FileCheck2,
  FolderInput,
  FolderOutput,
  LoaderCircle,
  Settings,
  ShieldCheck,
  Sparkles,
  Workflow
} from 'lucide-react'
import type {
  MetadataDraft,
  MarketplaceId,
  OutputAssetResult,
  ProcessProgressEvent,
  ScanResult,
  StudioSettings
} from '@shared/assets'
import { getMarketplaceProfile, marketplaceProfiles } from '@shared/marketplaces'
import ProcessLogPanel from './ProcessLogPanel'

interface ProcessingPageProps {
  scan: ScanResult | null
  drafts: Record<string, MetadataDraft>
  settings: StudioSettings
  isProcessing: boolean
  progress: {
    current: number
    total: number
    name: string
    succeeded: number
    failed: number
  } | null
  generatingIds: Set<string>
  outputFolder: string | null
  outputResults: Record<string, OutputAssetResult>
  processLogs: ProcessProgressEvent[]
  onStartAutomatic: () => Promise<void>
  onOpenOutput: () => Promise<void>
  onOpenSettings: () => void
  onClearLogs: () => void
  onMarketplaceChange: (marketplace: MarketplaceId) => void
}

function ProcessingPage({
  scan,
  drafts,
  settings,
  isProcessing,
  progress,
  generatingIds,
  outputFolder,
  outputResults,
  processLogs,
  onStartAutomatic,
  onOpenOutput,
  onOpenSettings,
  onClearLogs,
  onMarketplaceChange
}: ProcessingPageProps): React.JSX.Element {
  if (!scan) {
    return (
      <section className="empty-state feature-empty">
        <Workflow size={30} />
        <h2>Mulai alur otomatis</h2>
        <p>Pilih folder sumber, lalu folder output. Aplikasi mengerjakan seluruh antrean.</p>
        <button
          className="primary-button"
          type="button"
          onClick={() => void onStartAutomatic()}
          disabled={isProcessing}
        >
          <FolderInput size={18} /> Pilih sumber dan output
        </button>
      </section>
    )
  }

  const profile = getMarketplaceProfile(settings.marketplace)
  const providerLabel =
    settings.aiProvider === 'gemini' ? settings.geminiModel : settings.ollamaModel
  const generated = scan.assets.filter(
    (asset) =>
      drafts[asset.id]?.status === 'generated' &&
      drafts[asset.id]?.marketplace === settings.marketplace
  ).length
  const outputReady = Object.values(outputResults).filter(
    (result) => result.status === 'embedded'
  ).length
  const failed = Object.values(outputResults).filter((result) => result.status === 'failed').length
  const progressPercent = progress
    ? Math.round((progress.current / Math.max(1, progress.total)) * 100)
    : 0

  return (
    <section className="feature-page processing-page">
      <div className="processing-summary">
        <div>
          <span>Total file</span>
          <strong>{scan.assets.length}</strong>
        </div>
        <div>
          <span>Metadata siap</span>
          <strong>{generated}</strong>
        </div>
        <div>
          <span>Output tertanam</span>
          <strong>{outputReady}</strong>
        </div>
        <div>
          <span>Output gagal</span>
          <strong>{failed}</strong>
        </div>
      </div>

      <div className="feature-card auto-workflow-card">
        <div className="workflow-paths">
          <div className="workflow-path is-ready">
            <span>
              <FolderInput size={18} /> Sumber
            </span>
            <strong title={scan.folder ?? ''}>{scan.folder}</strong>
          </div>
          <ArrowRight className="workflow-arrow" size={20} aria-hidden="true" />
          <div className={`workflow-path${outputFolder ? ' is-ready' : ''}`}>
            <span>
              <FolderOutput size={18} /> Output
            </span>
            <strong title={outputFolder ?? ''}>
              {outputFolder ?? 'Pilih saat proses dimulai'}
            </strong>
          </div>
        </div>
        <div className="workflow-profile-bar">
          <label>
            Marketplace tujuan
            <select
              value={settings.marketplace}
              onChange={(event) => onMarketplaceChange(event.target.value as MarketplaceId)}
              disabled={isProcessing}
            >
              {marketplaceProfiles.map((marketplace) => (
                <option key={marketplace.id} value={marketplace.id}>
                  {marketplace.label}
                </option>
              ))}
            </select>
          </label>
          <div>
            <strong>{profile.summary}</strong>
            <small>{profile.note}</small>
          </div>
          <span className="provider-badge">
            {settings.aiProvider === 'gemini' ? 'Gemini cloud' : 'Ollama lokal'}
          </span>
        </div>
        <div className="workflow-meta">
          <div>
            <p className="eyebrow">{profile.label.toLocaleUpperCase()} · OTOMATIS · BERURUTAN</p>
            <h2>{providerLabel}</h2>
            <p>
              AI membuat metadata, lalu XMP/IPTC ditanam dan dibaca ulang untuk verifikasi. File
              sumber tidak diubah.
            </p>
          </div>
          <div className="processing-actions">
            <button
              className="ghost-button"
              type="button"
              onClick={onOpenSettings}
              disabled={isProcessing}
            >
              <Settings size={17} /> Pengaturan
            </button>
            {outputFolder && !isProcessing && outputReady > 0 && (
              <button className="ghost-button" type="button" onClick={() => void onOpenOutput()}>
                <ExternalLink size={17} /> Buka output
              </button>
            )}
            <button
              className="primary-button"
              type="button"
              onClick={() => void onStartAutomatic()}
              disabled={isProcessing || scan.assets.length === 0}
            >
              {isProcessing ? <LoaderCircle className="spin" size={18} /> : <Sparkles size={18} />}
              {isProcessing ? 'Memproses seluruh antrean…' : 'Pilih output & proses semua'}
            </button>
          </div>
        </div>
        <div className="embedded-note">
          <ShieldCheck size={16} />
          Metadata tertanam di file output. Pembacaan otomatis tetap bergantung pada format dan
          portal tujuan.
        </div>
      </div>

      {progress && (
        <div className="batch-progress" role="status" aria-live="polite">
          <div>
            <span>
              Memproses <strong>{progress.name}</strong>
            </span>
            <strong>
              {progress.current} / {progress.total} · {progressPercent}%
            </strong>
          </div>
          <progress value={progress.current} max={progress.total} />
          <small>
            {progress.succeeded} berhasil · {progress.failed} gagal
          </small>
        </div>
      )}

      <div className="feature-card processing-list">
        {scan.assets.map((asset) => {
          const draft = drafts[asset.id]
          const output = outputResults[asset.id]
          const processing = generatingIds.has(asset.id)
          return (
            <div className="processing-row" key={asset.id}>
              <div>
                <strong>{asset.name}</strong>
                <small>{asset.relativePath}</small>
              </div>
              {processing ? (
                <span className="status-badge status-processing">
                  <LoaderCircle className="spin" size={13} /> Memproses
                </span>
              ) : output?.status === 'embedded' ? (
                <span className="status-badge status-generated" title={output.outputPath ?? ''}>
                  <FileCheck2 size={13} /> Output siap
                </span>
              ) : output?.status === 'failed' ? (
                <span className="status-badge status-error" title={output.message}>
                  <AlertCircle size={13} /> Output gagal
                </span>
              ) : draft?.status === 'generated' && draft.marketplace === settings.marketplace ? (
                <span className="status-badge status-draft">
                  <CheckCircle2 size={13} /> Metadata siap
                </span>
              ) : draft?.status === 'error' ? (
                <span className="status-badge status-error" title={draft.error ?? ''}>
                  <AlertCircle size={13} /> AI gagal
                </span>
              ) : (
                <span className="status-badge status-unprocessed">Menunggu</span>
              )}
            </div>
          )
        })}
      </div>
      <ProcessLogPanel events={processLogs} onClear={onClearLogs} />
    </section>
  )
}

export default ProcessingPage
