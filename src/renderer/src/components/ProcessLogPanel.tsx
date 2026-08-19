import { useEffect, useMemo, useState } from 'react'
import { AlertCircle, CheckCircle2, Clock3, LoaderCircle, RotateCcw, Trash2 } from 'lucide-react'
import type { ProcessProgressEvent, ProcessStage } from '@shared/assets'

interface ProcessLogPanelProps {
  events: ProcessProgressEvent[]
  onClear: () => void
}

const terminalStages = new Set<ProcessStage>(['completed', 'failed'])

const stageLabels: Record<ProcessStage, string> = {
  queued: 'Antrean',
  previewing: 'Preview',
  requesting: 'Mengirim',
  generating: 'AI bekerja',
  parsing: 'Validasi',
  retrying: 'Coba ulang',
  saving: 'Menyimpan',
  copying: 'Menyalin',
  embedding: 'Menanam',
  verifying: 'Verifikasi',
  completed: 'Berhasil',
  failed: 'Gagal'
}

function formatDuration(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return minutes > 0 ? `${minutes}m ${seconds.toString().padStart(2, '0')}d` : `${seconds}d`
}

function formatTime(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function ProcessLogPanel({ events, onClear }: ProcessLogPanelProps): React.JSX.Element {
  const [clock, setClock] = useState(() => Date.now())
  const latestByJob = useMemo(() => {
    const jobs = new Map<string, ProcessProgressEvent>()
    for (const event of events) jobs.set(event.jobId, event)
    return [...jobs.values()]
  }, [events])
  const activeJobs = latestByJob.filter((event) => !terminalStages.has(event.stage))
  const current = activeJobs.at(-1) ?? events.at(-1) ?? null
  const successful = latestByJob.filter((event) => event.stage === 'completed').length
  const failed = latestByJob.filter((event) => event.stage === 'failed').length

  useEffect(() => {
    if (activeJobs.length === 0) return undefined
    const timer = window.setInterval(() => setClock(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [activeJobs.length])

  const currentStartedAt = current
    ? events.find((event) => event.jobId === current.jobId)?.timestamp
    : null
  const currentElapsed = current
    ? terminalStages.has(current.stage) || !currentStartedAt
      ? current.elapsedMs
      : Math.max(current.elapsedMs, clock - new Date(currentStartedAt).getTime())
    : 0
  const visibleEvents = events.slice(-120).reverse()

  return (
    <section className="process-log" aria-label="Log proses AI">
      <div className="process-log-header">
        <div>
          <span className="process-log-title">Log proses</span>
          <span className="process-log-summary">
            {activeJobs.length} aktif · {successful} berhasil · {failed} gagal
          </span>
        </div>
        <button
          className="process-log-clear"
          type="button"
          onClick={onClear}
          disabled={events.length === 0}
          aria-label="Bersihkan log proses"
        >
          <Trash2 size={13} /> Bersihkan
        </button>
      </div>

      {current ? (
        <div
          className={`process-current process-current-${current.stage}`}
          role="status"
          aria-live="polite"
        >
          <div className="process-current-line">
            <span className="process-current-file">
              {terminalStages.has(current.stage) ? (
                current.stage === 'completed' ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <AlertCircle size={14} />
                )
              ) : current.stage === 'retrying' ? (
                <RotateCcw size={14} />
              ) : (
                <LoaderCircle className="spin" size={14} />
              )}
              <strong>{current.fileName}</strong>
            </span>
            <span>
              {stageLabels[current.stage]} · {current.percent}% · {formatDuration(currentElapsed)}
            </span>
          </div>
          <div
            className="process-progress-track"
            role="progressbar"
            aria-label={`Progres ${current.fileName}`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={current.percent}
          >
            <span style={{ transform: `scaleX(${current.percent / 100})` }} />
          </div>
          <p>{current.message}</p>
        </div>
      ) : (
        <div className="process-log-empty">
          <Clock3 size={15} /> Log akan tampil saat metadata mulai dibuat.
        </div>
      )}

      {visibleEvents.length > 0 && (
        <div className="process-log-events" aria-label="Riwayat tahapan proses">
          {visibleEvents.map((event, index) => (
            <div
              className={`process-log-row process-log-row-${event.stage}`}
              key={`${event.jobId}-${event.stage}-${event.timestamp}-${index}`}
            >
              <time dateTime={event.timestamp}>{formatTime(event.timestamp)}</time>
              <span className="process-log-stage">{stageLabels[event.stage]}</span>
              <strong title={event.fileName}>{event.fileName}</strong>
              <span title={event.message}>{event.message}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default ProcessLogPanel
