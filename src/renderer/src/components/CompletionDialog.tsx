import { useEffect, useRef } from 'react'
import { AlertTriangle, CheckCircle2, FolderOpen, X } from 'lucide-react'

export interface BatchCompletionSummary {
  total: number
  succeeded: number
  failed: number
  outputFolder: string
  revealPath: string | null
}

interface CompletionDialogProps {
  summary: BatchCompletionSummary
  onClose: () => void
  onOpenOutput: () => Promise<void>
}

function CompletionDialog({
  summary,
  onClose,
  onOpenOutput
}: CompletionDialogProps): React.JSX.Element {
  const dialogRef = useRef<HTMLDivElement>(null)
  const primaryButtonRef = useRef<HTMLButtonElement>(null)
  const allSuccessful = summary.failed === 0 && summary.succeeded === summary.total

  useEffect(() => {
    primaryButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab' || !dialogRef.current) return

      const controls = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled)')
      )
      if (controls.length === 0) return
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <div className="completion-overlay" role="presentation">
      <div
        className={`completion-dialog${allSuccessful ? ' is-success' : ' is-warning'}`}
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="completion-title"
        aria-describedby="completion-description"
      >
        <button
          className="completion-close"
          type="button"
          onClick={onClose}
          aria-label="Tutup ringkasan pemrosesan"
        >
          <X size={18} />
        </button>

        <div className="completion-icon" aria-hidden="true">
          {allSuccessful ? <CheckCircle2 size={34} /> : <AlertTriangle size={34} />}
        </div>
        <p className="eyebrow">PEMROSESAN SELESAI</p>
        <h2 id="completion-title">
          {allSuccessful
            ? 'Seluruh file berhasil diproses'
            : 'Pemrosesan selesai dengan beberapa catatan'}
        </h2>
        <p id="completion-description" className="completion-description">
          {allSuccessful
            ? `Sebanyak ${summary.succeeded} file telah selesai. Metadata berhasil ditanam dan diverifikasi pada seluruh file output.`
            : `${summary.succeeded} dari ${summary.total} file berhasil diproses. ${summary.failed} file memerlukan pemeriksaan lebih lanjut pada log proses.`}
        </p>

        <div className="completion-stats" aria-label="Ringkasan hasil batch">
          <div>
            <span>Total</span>
            <strong>{summary.total}</strong>
          </div>
          <div>
            <span>Berhasil</span>
            <strong>{summary.succeeded}</strong>
          </div>
          <div>
            <span>Gagal</span>
            <strong>{summary.failed}</strong>
          </div>
        </div>

        <div className="completion-output">
          <span>Folder output</span>
          <strong title={summary.outputFolder}>{summary.outputFolder}</strong>
        </div>

        <div className="completion-actions">
          <button className="ghost-button" type="button" onClick={onClose}>
            Tutup
          </button>
          <button
            className="primary-button"
            type="button"
            ref={primaryButtonRef}
            onClick={() => void onOpenOutput()}
          >
            <FolderOpen size={18} /> Buka folder output
          </button>
        </div>
      </div>
    </div>
  )
}

export default CompletionDialog
