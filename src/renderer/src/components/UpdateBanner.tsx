import { CheckCircle2, Download, LoaderCircle, RefreshCw } from 'lucide-react'
import type { AppUpdateStatus } from '@shared/assets'

interface UpdateBannerProps {
  status: AppUpdateStatus
  isBatchProcessing: boolean
  onDownload: () => Promise<void>
  onInstall: () => Promise<void>
}

function UpdateBanner({
  status,
  isBatchProcessing,
  onDownload,
  onInstall
}: UpdateBannerProps): React.JSX.Element | null {
  if (!['available', 'downloading', 'downloaded'].includes(status.phase)) return null

  const isDownloading = status.phase === 'downloading'
  const isDownloaded = status.phase === 'downloaded'

  return (
    <section
      className={`update-banner${isDownloaded ? ' is-ready' : ''}`}
      aria-live="polite"
      aria-label="Pembaruan aplikasi"
    >
      <div className="update-banner-icon" aria-hidden="true">
        {isDownloading ? (
          <LoaderCircle className="spin" size={20} />
        ) : isDownloaded ? (
          <CheckCircle2 size={20} />
        ) : (
          <Download size={20} />
        )}
      </div>
      <div className="update-banner-copy">
        <strong>
          {isDownloaded
            ? `Pembaruan ${status.version ?? ''} siap dipasang`
            : isDownloading
              ? `Mengunduh versi ${status.version ?? 'terbaru'}`
              : `Versi ${status.version ?? 'baru'} tersedia`}
        </strong>
        <span>
          {isDownloaded && isBatchProcessing
            ? 'Selesaikan batch yang sedang berjalan sebelum memulai ulang aplikasi.'
            : status.message}
        </span>
        {isDownloading && (
          <progress
            value={status.percent ?? 0}
            max={100}
            aria-label={`Progres unduhan ${status.percent ?? 0}%`}
          />
        )}
      </div>
      {status.phase === 'available' && (
        <button className="secondary-button" type="button" onClick={() => void onDownload()}>
          <Download size={17} /> Download update
        </button>
      )}
      {isDownloaded && (
        <button
          className="primary-button"
          type="button"
          onClick={() => void onInstall()}
          disabled={isBatchProcessing}
          title={isBatchProcessing ? 'Selesaikan batch sebelum memasang update.' : undefined}
        >
          <RefreshCw size={17} /> Restart &amp; install
        </button>
      )}
    </section>
  )
}

export default UpdateBanner
