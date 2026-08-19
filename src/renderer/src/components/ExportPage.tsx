import { FileJson, FileSpreadsheet, FolderOpen, LoaderCircle } from 'lucide-react'
import type { MetadataDraft, ScanResult } from '@shared/assets'

interface ExportPageProps {
  scan: ScanResult | null
  drafts: Record<string, MetadataDraft>
  isExporting: boolean
  message: string | null
  onSelectFolder: () => Promise<void>
  onExport: (format: 'csv' | 'json') => Promise<void>
}

function ExportPage({
  scan,
  drafts,
  isExporting,
  message,
  onSelectFolder,
  onExport
}: ExportPageProps): React.JSX.Element {
  if (!scan) {
    return (
      <section className="empty-state feature-empty">
        <FileSpreadsheet size={30} />
        <h2>Belum ada library untuk diekspor</h2>
        <p>Pilih folder dan buat metadata sebelum melakukan export.</p>
        <button className="primary-button" type="button" onClick={() => void onSelectFolder()}>
          <FolderOpen size={18} /> Pilih folder
        </button>
      </section>
    )
  }

  const ready = scan.assets.filter((asset) => {
    const draft = drafts[asset.id]
    return draft && (draft.title || draft.description || draft.keywords.length)
  }).length

  return (
    <section className="feature-page export-page">
      <div className="feature-card export-summary">
        <p className="eyebrow">EXPORT READY</p>
        <strong>{ready}</strong>
        <span>dari {scan.assets.length} asset memiliki metadata</span>
        {message && <div className="connection-result is-success">{message}</div>}
      </div>

      <div className="export-options">
        <button
          className="feature-card export-option"
          type="button"
          disabled={ready === 0 || isExporting}
          onClick={() => void onExport('csv')}
        >
          {isExporting ? (
            <LoaderCircle className="spin" size={24} />
          ) : (
            <FileSpreadsheet size={24} />
          )}
          <strong>Export CSV</strong>
          <span>Filename, title, description, dan keywords untuk spreadsheet/microstock.</span>
        </button>
        <button
          className="feature-card export-option"
          type="button"
          disabled={ready === 0 || isExporting}
          onClick={() => void onExport('json')}
        >
          {isExporting ? <LoaderCircle className="spin" size={24} /> : <FileJson size={24} />}
          <strong>Export JSON</strong>
          <span>Data lengkap beserta status, provider, dan waktu pembaruan.</span>
        </button>
      </div>
    </section>
  )
}

export default ExportPage
