import { useState } from 'react'
import {
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
  KeyRound,
  LoaderCircle,
  RefreshCw,
  Save,
  Server,
  ShieldCheck,
  Trash2,
  XCircle
} from 'lucide-react'
import type {
  AppUpdateStatus,
  ConnectionResult,
  GeminiKeySummary,
  StudioSettings
} from '@shared/assets'
import { getMarketplaceProfile, marketplaceProfiles } from '@shared/marketplaces'

interface SettingsPageProps {
  settings: StudioSettings
  appVersion: string | null
  updateStatus: AppUpdateStatus
  connection: ConnectionResult | null
  geminiKeys: GeminiKeySummary[]
  isSaving: boolean
  isTesting: boolean
  isManagingKeys: boolean
  onChange: (settings: StudioSettings) => void
  onSave: () => Promise<void>
  onTest: () => Promise<void>
  onAddGeminiKey: (apiKey: string) => Promise<boolean>
  onRemoveGeminiKey: (keyId: string) => Promise<void>
  onCheckForUpdates: () => Promise<void>
  onDownloadUpdate: () => Promise<void>
  onInstallUpdate: () => Promise<void>
  isBatchProcessing: boolean
}

function SettingsPage({
  settings,
  appVersion,
  updateStatus,
  connection,
  geminiKeys,
  isSaving,
  isTesting,
  isManagingKeys,
  onChange,
  onSave,
  onTest,
  onAddGeminiKey,
  onRemoveGeminiKey,
  onCheckForUpdates,
  onDownloadUpdate,
  onInstallUpdate,
  isBatchProcessing
}: SettingsPageProps): React.JSX.Element {
  const [newGeminiKey, setNewGeminiKey] = useState('')
  const profile = getMarketplaceProfile(settings.marketplace)

  const submitGeminiKey = async (): Promise<void> => {
    if (!newGeminiKey.trim()) return
    const saved = await onAddGeminiKey(newGeminiKey)
    if (saved) setNewGeminiKey('')
  }

  return (
    <section className="feature-page settings-page">
      <div className="feature-card settings-card">
        <div className="feature-card-heading">
          <div className="feature-icon">
            <Cpu size={22} />
          </div>
          <div>
            <h2>Mesin AI</h2>
            <p>
              Ollama tetap menjadi default lokal. Gemini tersedia sebagai provider cloud opsional.
            </p>
          </div>
        </div>

        <div className="provider-switch" aria-label="Pilih provider AI">
          <button
            type="button"
            className={settings.aiProvider === 'ollama' ? 'is-selected' : ''}
            onClick={() => onChange({ ...settings, aiProvider: 'ollama' })}
          >
            <Cpu size={18} />
            <span>
              <strong>Ollama</strong>
              <small>Lokal · default · tanpa API key</small>
            </span>
          </button>
          <button
            type="button"
            className={settings.aiProvider === 'gemini' ? 'is-selected' : ''}
            onClick={() => onChange({ ...settings, aiProvider: 'gemini' })}
          >
            <Cloud size={18} />
            <span>
              <strong>Gemini API</strong>
              <small>Cloud · free tier tersedia · multi-key</small>
            </span>
          </button>
        </div>

        {settings.aiProvider === 'ollama' ? (
          <div className="settings-grid">
            <label>
              URL Ollama
              <input
                value={settings.ollamaUrl}
                onChange={(event) => onChange({ ...settings, ollamaUrl: event.target.value })}
                placeholder="http://127.0.0.1:11434"
              />
              <small>Untuk keamanan, aplikasi hanya menerima localhost/127.0.0.1.</small>
            </label>
            <label>
              Model vision
              <input
                value={settings.ollamaModel}
                list="ollama-models"
                onChange={(event) => onChange({ ...settings, ollamaModel: event.target.value })}
                placeholder="qwen3-vl:2b"
              />
              <datalist id="ollama-models">
                {connection?.models.map((model) => (
                  <option key={model} value={model} />
                ))}
              </datalist>
              <small>Rekomendasi ringan: qwen3-vl:2b.</small>
            </label>
          </div>
        ) : (
          <div className="gemini-settings">
            <label className="gemini-model-field">
              Model Gemini
              <select
                value={settings.geminiModel}
                onChange={(event) =>
                  onChange({
                    ...settings,
                    geminiModel:
                      event.target.value === 'gemini-2.5-flash-lite'
                        ? 'gemini-2.5-flash-lite'
                        : 'gemini-2.5-flash'
                  })
                }
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash</option>
                <option value="gemini-2.5-flash-lite">Gemini 2.5 Flash-Lite</option>
              </select>
              <small>
                Keduanya menyediakan free tier; batas penggunaan mengikuti project Google.
              </small>
            </label>

            <div className="gemini-key-panel">
              <div className="gemini-key-heading">
                <span>
                  <KeyRound size={16} /> API key terenkripsi
                </span>
                <small>{geminiKeys.length} tersimpan</small>
              </div>
              <div className="gemini-key-add">
                <input
                  type="password"
                  value={newGeminiKey}
                  onChange={(event) => setNewGeminiKey(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void submitGeminiKey()
                  }}
                  placeholder="Tempel Gemini API key baru"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => void submitGeminiKey()}
                  disabled={isManagingKeys || !newGeminiKey.trim()}
                >
                  {isManagingKeys ? (
                    <LoaderCircle className="spin" size={16} />
                  ) : (
                    <KeyRound size={16} />
                  )}
                  Tambah key
                </button>
              </div>
              {geminiKeys.length > 0 ? (
                <div className="gemini-key-list">
                  {geminiKeys.map((key) => (
                    <div key={key.id}>
                      <span>
                        <ShieldCheck size={15} /> {key.label}
                      </span>
                      <button
                        type="button"
                        aria-label={`Hapus ${key.label}`}
                        title={`Hapus ${key.label}`}
                        onClick={() => void onRemoveGeminiKey(key.id)}
                        disabled={isManagingKeys}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="gemini-key-empty">
                  Belum ada key. Tambahkan minimal satu key untuk memakai Gemini.
                </p>
              )}
              <p className="provider-privacy-note">
                Preview file dikirim ke Google saat Gemini dipilih. Gunakan key dari project Google
                yang berbeda jika ingin kuota terpisah; beberapa key dalam project yang sama berbagi
                limit.
              </p>
            </div>
          </div>
        )}

        {connection && (
          <div className={`connection-result ${connection.ok ? 'is-success' : 'is-error'}`}>
            {connection.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
            <span>{connection.message}</span>
          </div>
        )}

        <div className="settings-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => void onTest()}
            disabled={isTesting || (settings.aiProvider === 'gemini' && geminiKeys.length === 0)}
          >
            {isTesting ? <LoaderCircle className="spin" size={17} /> : <Server size={17} />}
            Test {settings.aiProvider === 'gemini' ? 'Gemini' : 'Ollama'}
          </button>
          <button
            className="primary-button"
            type="button"
            onClick={() => void onSave()}
            disabled={isSaving}
          >
            {isSaving ? <LoaderCircle className="spin" size={17} /> : <Save size={17} />}
            Simpan pengaturan
          </button>
        </div>
      </div>

      <div className="feature-card settings-card marketplace-settings">
        <div className="feature-card-heading compact-heading">
          <div>
            <h2>Format marketplace</h2>
            <p>Profil mengatur gaya judul, urutan, dan batas keyword sebelum batch dimulai.</p>
          </div>
        </div>
        <div className="marketplace-grid" role="radiogroup" aria-label="Marketplace tujuan">
          {marketplaceProfiles.map((marketplace) => (
            <button
              key={marketplace.id}
              type="button"
              role="radio"
              aria-checked={settings.marketplace === marketplace.id}
              className={settings.marketplace === marketplace.id ? 'is-selected' : ''}
              onClick={() =>
                onChange({
                  ...settings,
                  marketplace: marketplace.id,
                  keywordCount: marketplace.recommendedKeywords,
                  metadataLanguage: marketplace.requiresEnglish ? 'en' : settings.metadataLanguage
                })
              }
            >
              <strong>{marketplace.label}</strong>
              <small>{marketplace.summary}</small>
            </button>
          ))}
        </div>
        <div className="marketplace-detail">
          <span>{profile.label}</span>
          <p>{profile.note}</p>
          <label>
            Target keyword
            <input
              type="number"
              min={profile.minKeywords}
              max={profile.maxKeywords}
              value={settings.keywordCount}
              onChange={(event) =>
                onChange({ ...settings, keywordCount: Number(event.target.value) })
              }
            />
            <small>
              Diizinkan {profile.minKeywords}–{profile.maxKeywords}; rekomendasi{' '}
              {profile.recommendedKeywords}.
            </small>
          </label>
          <label>
            Bahasa metadata
            <select
              value={settings.metadataLanguage}
              disabled={profile.requiresEnglish}
              onChange={(event) =>
                onChange({
                  ...settings,
                  metadataLanguage: event.target.value === 'id' ? 'id' : 'en'
                })
              }
            >
              <option value="en">English — direkomendasikan untuk microstock</option>
              <option value="id">Bahasa Indonesia</option>
            </select>
            <small>
              {profile.requiresEnglish
                ? `${profile.label} mensyaratkan metadata English.`
                : 'Gunakan satu bahasa secara konsisten dalam satu aset.'}
            </small>
          </label>
        </div>
      </div>

      <div className="feature-card setup-guide">
        {settings.aiProvider === 'ollama' ? (
          <>
            <h3>Jika Ollama belum terpasang</h3>
            <ol>
              <li>Instal Ollama untuk Windows.</li>
              <li>Buka PowerShell baru.</li>
              <li>
                <code>ollama run qwen3-vl:2b</code>
              </li>
              <li>
                Kembali ke aplikasi lalu klik <strong>Test Ollama</strong>.
              </li>
            </ol>
          </>
        ) : (
          <>
            <h3>Gemini free tier</h3>
            <p>
              Gemini 2.5 Flash memiliki free tier. Ketersediaan, rate limit, dan kebijakan
              penggunaan data mengikuti project serta ketentuan Google AI Studio.
            </p>
          </>
        )}
      </div>

      <div className="feature-card update-settings-card">
        <div className="feature-card-heading compact-heading">
          <div>
            <h2>Pembaruan aplikasi</h2>
            <p>
              Versi terpasang: <strong>{appVersion ?? '—'}</strong>. Aplikasi memeriksa rilis resmi
              GitHub secara otomatis.
            </p>
          </div>
        </div>
        <div className={`update-settings-status is-${updateStatus.phase}`} aria-live="polite">
          {updateStatus.phase === 'downloading' ? (
            <LoaderCircle className="spin" size={18} />
          ) : updateStatus.phase === 'downloaded' || updateStatus.phase === 'up-to-date' ? (
            <CheckCircle2 size={18} />
          ) : updateStatus.phase === 'available' ? (
            <Download size={18} />
          ) : (
            <RefreshCw size={18} />
          )}
          <span>{updateStatus.message}</span>
          {updateStatus.phase === 'downloading' && <strong>{updateStatus.percent ?? 0}%</strong>}
        </div>
        <div className="settings-actions">
          <button
            className="secondary-button"
            type="button"
            onClick={() => void onCheckForUpdates()}
            disabled={updateStatus.phase === 'checking' || updateStatus.phase === 'downloading'}
          >
            {updateStatus.phase === 'checking' ? (
              <LoaderCircle className="spin" size={17} />
            ) : (
              <RefreshCw size={17} />
            )}
            Periksa update
          </button>
          {updateStatus.phase === 'available' && (
            <button
              className="primary-button"
              type="button"
              onClick={() => void onDownloadUpdate()}
            >
              <Download size={17} /> Download update
            </button>
          )}
          {updateStatus.phase === 'downloaded' && (
            <button
              className="primary-button"
              type="button"
              onClick={() => void onInstallUpdate()}
              disabled={isBatchProcessing}
            >
              <RefreshCw size={17} /> Restart &amp; install
            </button>
          )}
        </div>
      </div>
    </section>
  )
}

export default SettingsPage
