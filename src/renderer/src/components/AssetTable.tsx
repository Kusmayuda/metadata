import { AlertCircle, CheckCircle2, FileCheck2, FileImage, Film, Shapes } from 'lucide-react'
import type {
  AssetKind,
  AssetRecord,
  MarketplaceId,
  MetadataDraft,
  OutputAssetResult,
  ProcessProgressEvent
} from '@shared/assets'

interface AssetTableProps {
  assets: AssetRecord[]
  drafts: Record<string, MetadataDraft>
  generatingIds: Set<string>
  progressByAsset: Record<string, ProcessProgressEvent>
  outputResults: Record<string, OutputAssetResult>
  selectedId: string | null
  onSelect: (assetId: string) => void
  marketplace: MarketplaceId
}

const icons: Record<AssetKind, typeof FileImage> = {
  image: FileImage,
  video: Film,
  vector: Shapes
}

const labels: Record<AssetKind, string> = {
  image: 'Gambar',
  video: 'Video',
  vector: 'Vector'
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toLocaleString('id-ID', { maximumFractionDigits: 1 })} ${units[unit]}`
}

function AssetTable({
  assets,
  drafts,
  generatingIds,
  progressByAsset,
  outputResults,
  selectedId,
  onSelect,
  marketplace
}: AssetTableProps): React.JSX.Element {
  if (assets.length === 0) {
    return (
      <div className="table-empty">
        <FileImage size={24} />
        <strong>Tidak ada asset yang cocok</strong>
        <span>Ubah kata pencarian atau filter format.</span>
      </div>
    )
  }

  return (
    <div className="asset-table" role="table" aria-label="Daftar asset">
      <div className="asset-table-head" role="row">
        <span role="columnheader">File</span>
        <span role="columnheader">Jenis</span>
        <span role="columnheader">Ukuran</span>
        <span role="columnheader">Status</span>
      </div>
      <div className="asset-table-body" role="rowgroup">
        {assets.map((asset) => {
          const Icon = icons[asset.kind]
          const draft = drafts[asset.id]
          const generating = generatingIds.has(asset.id)
          const progress = progressByAsset[asset.id]
          const output = outputResults[asset.id]
          return (
            <button
              key={asset.id}
              className={`asset-row${selectedId === asset.id ? ' is-selected' : ''}`}
              type="button"
              role="row"
              onClick={() => onSelect(asset.id)}
            >
              <span className="asset-file" role="cell">
                <span className={`file-kind-icon kind-${asset.kind}`} aria-hidden="true">
                  <Icon size={18} />
                </span>
                <span>
                  <strong>{asset.name}</strong>
                  <small>{asset.relativePath}</small>
                </span>
              </span>
              <span role="cell">
                <span className="type-badge">
                  {labels[asset.kind]} · {asset.extension}
                </span>
              </span>
              <span className="cell-muted" role="cell">
                {formatBytes(asset.size)}
              </span>
              <span role="cell">
                {generating ? (
                  <span className="status-badge status-processing" title={progress?.message}>
                    Memproses {progress?.percent ?? 0}%
                  </span>
                ) : output?.status === 'embedded' ? (
                  <span className="status-badge status-generated" title={output.outputPath ?? ''}>
                    <FileCheck2 size={13} /> Output siap
                  </span>
                ) : output?.status === 'failed' ? (
                  <span className="status-badge status-error" title={output.message}>
                    <AlertCircle size={13} /> Output gagal
                  </span>
                ) : draft?.status === 'generated' && draft.marketplace === marketplace ? (
                  <span className="status-badge status-generated">
                    <CheckCircle2 size={13} /> Siap
                  </span>
                ) : draft?.status === 'generated' ? (
                  <span className="status-badge status-draft">Profil lain</span>
                ) : draft?.status === 'error' ? (
                  <span className="status-badge status-error">
                    <AlertCircle size={13} /> Gagal
                  </span>
                ) : (
                  <span className="status-badge status-unprocessed">Belum diproses</span>
                )}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default AssetTable
