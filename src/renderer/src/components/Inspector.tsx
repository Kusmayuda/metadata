import { useEffect, useState } from 'react'
import { AlertCircle, FileImage, Film, LoaderCircle, Save, Shapes, Sparkles } from 'lucide-react'
import type {
  AssetKind,
  AssetPreview,
  AssetRecord,
  MarketplaceId,
  MetadataDraft
} from '@shared/assets'
import { MAX_KEYWORDS_PER_ASSET } from '@shared/assets'

interface InspectorProps {
  asset: AssetRecord | null
  draft: MetadataDraft | null
  isGenerating: boolean
  onChange: (draft: MetadataDraft) => void
  onSave: (draft: MetadataDraft) => Promise<void>
  onGenerate: (asset: AssetRecord) => Promise<void>
  marketplace: MarketplaceId
}

const placeholders: Record<AssetKind, typeof FileImage> = {
  image: FileImage,
  video: Film,
  vector: Shapes
}

function formatBytes(bytes: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'unit',
    unit: bytes >= 1024 * 1024 ? 'megabyte' : 'kilobyte',
    maximumFractionDigits: 2
  }).format(bytes >= 1024 * 1024 ? bytes / 1024 / 1024 : bytes / 1024)
}

function emptyDraft(asset: AssetRecord): MetadataDraft {
  return {
    assetId: asset.id,
    filePath: asset.path,
    title: '',
    description: '',
    keywords: [],
    status: 'unprocessed',
    provider: null,
    marketplace: null,
    updatedAt: new Date().toISOString(),
    error: null
  }
}

function Inspector({
  asset,
  draft,
  isGenerating,
  onChange,
  onSave,
  onGenerate,
  marketplace
}: InspectorProps): React.JSX.Element {
  const [preview, setPreview] = useState<{ assetId: string; value: AssetPreview } | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true
    if (!asset) {
      return () => {
        active = false
      }
    }

    void window.metadataStudio.createThumbnail(asset.path).then((value) => {
      if (active) setPreview({ assetId: asset.id, value })
    })

    return () => {
      active = false
    }
  }, [asset])

  if (!asset) {
    return (
      <aside className="inspector inspector-empty">
        <FileImage size={25} />
        <strong>Pilih sebuah asset</strong>
        <p>Detail file, preview, dan editor metadata akan tampil di panel ini.</p>
      </aside>
    )
  }

  const currentDraft = draft ?? emptyDraft(asset)
  const Placeholder = placeholders[asset.kind]
  const previewReady = preview?.assetId === asset.id
  const previewValue = previewReady ? preview.value : null
  const hasMetadata = Boolean(
    currentDraft.title || currentDraft.description || currentDraft.keywords.length
  )
  const draftMatchesMarketplace = currentDraft.marketplace === marketplace

  const update = (changes: Partial<MetadataDraft>): void => {
    onChange({
      ...currentDraft,
      ...changes,
      status: 'generated',
      marketplace,
      error: null,
      updatedAt: new Date().toISOString()
    })
  }

  const save = async (): Promise<void> => {
    setIsSaving(true)
    try {
      await onSave(currentDraft)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <aside className="inspector" aria-label="Detail asset">
      <div className="inspector-heading">
        <div>
          <p className="eyebrow">ASSET DETAIL</p>
          <h2>{asset.name}</h2>
        </div>
        <span className="type-badge">{asset.extension}</span>
      </div>

      <div className="preview-frame">
        {!previewReady ? (
          <LoaderCircle className="spin" size={26} aria-label="Membuat preview" />
        ) : previewValue?.dataUrl ? (
          <img src={previewValue.dataUrl} alt={`Preview ${asset.name}`} />
        ) : (
          <div className="preview-placeholder">
            <Placeholder size={34} />
            <span>{previewValue?.error ?? 'Preview tidak tersedia untuk format ini.'}</span>
          </div>
        )}
      </div>

      <dl className="file-details">
        <div>
          <dt>Jenis</dt>
          <dd>{asset.kind}</dd>
        </div>
        <div>
          <dt>Ukuran</dt>
          <dd>{formatBytes(asset.size)}</dd>
        </div>
        <div>
          <dt>Diubah</dt>
          <dd>{new Date(asset.modifiedAt).toLocaleString('id-ID')}</dd>
        </div>
        <div>
          <dt>Path</dt>
          <dd title={asset.path}>{asset.relativePath}</dd>
        </div>
      </dl>

      <div className="metadata-preview">
        <div className="section-title">
          <span>Metadata</span>
          <span
            className={`status-badge status-${currentDraft.status === 'generated' && !draftMatchesMarketplace ? 'draft' : currentDraft.status}`}
          >
            {currentDraft.status === 'generated' && !draftMatchesMarketplace
              ? 'Profil lain'
              : currentDraft.status === 'generated'
                ? 'Siap'
                : currentDraft.status === 'error'
                  ? 'Gagal'
                  : 'Belum dibuat'}
          </span>
        </div>

        {currentDraft.error && (
          <div className="inline-error" role="alert">
            <AlertCircle size={15} />
            <span>{currentDraft.error}</span>
          </div>
        )}

        <label>
          Judul
          <input
            value={currentDraft.title}
            onChange={(event) => update({ title: event.target.value })}
            placeholder="Judul microstock"
          />
        </label>
        <label>
          Deskripsi
          <textarea
            value={currentDraft.description}
            onChange={(event) => update({ description: event.target.value })}
            rows={3}
            placeholder="Deskripsi visual yang faktual"
          />
        </label>
        <label>
          Keywords
          <textarea
            value={currentDraft.keywords.join(', ')}
            onChange={(event) =>
              update({
                keywords: event.target.value
                  .split(',')
                  .map((value) => value.trim())
                  .slice(0, MAX_KEYWORDS_PER_ASSET)
              })
            }
            rows={3}
            placeholder="keyword satu, keyword dua, keyword tiga"
          />
          <small aria-live="polite">
            {currentDraft.keywords.filter(Boolean).length}/{MAX_KEYWORDS_PER_ASSET} keyword
            {currentDraft.keywords.filter(Boolean).length >= MAX_KEYWORDS_PER_ASSET
              ? ' · batas tercapai'
              : ''}
          </small>
        </label>

        <div className="inspector-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => void onGenerate(asset)}
            disabled={isGenerating}
          >
            {isGenerating ? <LoaderCircle className="spin" size={17} /> : <Sparkles size={17} />}
            {isGenerating ? 'Memproses…' : hasMetadata ? 'Generate ulang' : 'Generate metadata'}
          </button>
          <button
            className="ghost-button"
            type="button"
            onClick={() => void save()}
            disabled={isSaving || !hasMetadata}
          >
            {isSaving ? <LoaderCircle className="spin" size={16} /> : <Save size={16} />}
            Simpan
          </button>
        </div>
      </div>
    </aside>
  )
}

export default Inspector
