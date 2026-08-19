import type {
  AssetRecord,
  ConnectionResult,
  MetadataDraft,
  ProcessStage,
  StudioSettings
} from '../shared/assets'
import { getEffectiveKeywordCount } from '../shared/marketplaces'
import {
  createMetadataPrompt,
  createMetadataSchema,
  parseMetadataResponse,
  RetryableModelResponseError
} from './metadataPrompt'
import { createAssetPreview } from './preview'

interface OllamaTagsResponse {
  models?: Array<{ name?: string; model?: string }>
}

interface OllamaChatResponse {
  message?: { content?: string; thinking?: string }
  error?: string
  done?: boolean
  done_reason?: string
  eval_count?: number
}

export interface OllamaProgressUpdate {
  stage: ProcessStage
  percent: number
  message: string
  attempt: number
}

type OllamaProgressCallback = (update: OllamaProgressUpdate) => void

function validateLocalOllamaUrl(input: string): URL {
  const url = new URL(input)
  const localHosts = new Set(['127.0.0.1', 'localhost', '::1', '[::1]'])
  if (!localHosts.has(url.hostname) || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error('URL Ollama harus menunjuk ke localhost/127.0.0.1.')
  }
  return url
}

async function fetchJson<T>(url: URL, init: RequestInit, timeoutMs: number): Promise<T> {
  const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
  const body = (await response.json()) as T & { error?: string }
  if (!response.ok) throw new Error(body.error || `Ollama merespons HTTP ${response.status}.`)
  return body
}

export async function testOllama(settings: StudioSettings): Promise<ConnectionResult> {
  try {
    const base = validateLocalOllamaUrl(settings.ollamaUrl)
    const response = await fetchJson<OllamaTagsResponse>(new URL('/api/tags', base), {}, 8_000)
    const models = (response.models ?? [])
      .map((model) => model.name || model.model || '')
      .filter(Boolean)
    const modelReady = models.some(
      (model) => model === settings.ollamaModel || model.startsWith(`${settings.ollamaModel}:`)
    )
    return {
      ok: true,
      models,
      message: modelReady
        ? `Ollama terhubung dan model ${settings.ollamaModel} tersedia.`
        : `Ollama terhubung, tetapi model ${settings.ollamaModel} belum diunduh.`
    }
  } catch (error) {
    return {
      ok: false,
      models: [],
      message:
        error instanceof Error
          ? error.message
          : 'Ollama tidak dapat dihubungi pada alamat yang dipilih.'
    }
  }
}

export async function generateWithOllama(
  asset: AssetRecord,
  settings: StudioSettings,
  onProgress: OllamaProgressCallback = () => undefined
): Promise<MetadataDraft> {
  onProgress({
    stage: 'previewing',
    percent: 10,
    message: 'Membuat preview untuk analisis visual.',
    attempt: 1
  })
  const preview = await createAssetPreview(asset.path, { maxWidth: 720, maxHeight: 512 })
  if (!preview.dataUrl) {
    throw new Error(preview.error || 'Preview tidak tersedia untuk dianalisis oleh AI.')
  }

  const base = validateLocalOllamaUrl(settings.ollamaUrl)
  const image = preview.dataUrl.replace(/^data:[^;]+;base64,/, '')
  const keywordCount = getEffectiveKeywordCount(settings)
  const metadataSchema = createMetadataSchema(settings)
  const prompt = createMetadataPrompt(asset, settings)

  let lastResponseError: RetryableModelResponseError | null = null
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const requestingPercent = attempt === 1 ? 24 : 68
    const generatingPercent = attempt === 1 ? 36 : 72
    const parsingPercent = attempt === 1 ? 62 : 84

    onProgress({
      stage: 'requesting',
      percent: requestingPercent,
      message: `Mengirim preview ke ${settings.ollamaModel} (percobaan ${attempt}/2).`,
      attempt
    })
    onProgress({
      stage: 'generating',
      percent: generatingPercent,
      message: 'Ollama sedang membaca visual dan menyusun metadata.',
      attempt
    })

    const response = await fetchJson<OllamaChatResponse>(
      new URL('/api/chat', base),
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: settings.ollamaModel,
          stream: false,
          think: false,
          format: metadataSchema,
          options: { temperature: 0, num_ctx: 4096, num_predict: 640 },
          messages: [{ role: 'user', content: prompt, images: [image] }]
        })
      },
      5 * 60_000
    )

    onProgress({
      stage: 'parsing',
      percent: parsingPercent,
      message: `Memeriksa JSON hasil AI${response.eval_count ? ` (${response.eval_count} token)` : ''}.`,
      attempt
    })

    const content = response.message?.content?.trim() || response.message?.thinking?.trim()
    try {
      if (!content) {
        throw new RetryableModelResponseError(
          response.error || 'Ollama tidak mengembalikan metadata.'
        )
      }
      return parseMetadataResponse(content, asset, settings, `ollama:${settings.ollamaModel}`)
    } catch (error) {
      if (!(error instanceof RetryableModelResponseError)) throw error
      lastResponseError = error
      if (attempt === 2) break
      onProgress({
        stage: 'retrying',
        percent: 65,
        message: `${error.message} Mencoba ulang otomatis.`,
        attempt: 2
      })
    }
  }

  throw new Error(
    `AI tidak menghasilkan JSON lengkap setelah 2 percobaan otomatis. ${lastResponseError?.message ?? ''} Coba lagi atau kurangi jumlah keyword dari target ${keywordCount}.`.trim()
  )
}
