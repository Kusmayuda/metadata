import type {
  AssetRecord,
  ConnectionResult,
  MetadataDraft,
  ProcessStage,
  StudioSettings
} from '../shared/assets'
import {
  createMetadataPrompt,
  createMetadataSchema,
  parseMetadataResponse,
  RetryableModelResponseError
} from './metadataPrompt'
import { createAssetPreview } from './preview'
import { getGeminiCredentials, type GeminiCredential } from './store'

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> }
    finishReason?: string
  }>
  error?: { message?: string; status?: string }
}

export interface GeminiProgressUpdate {
  stage: ProcessStage
  percent: number
  message: string
  attempt: number
}

type GeminiProgressCallback = (update: GeminiProgressUpdate) => void

class GeminiHttpError extends Error {
  constructor(
    message: string,
    readonly statusCode: number
  ) {
    super(message)
  }
}

let preferredKeyId: string | null = null

function orderedCredentials(credentials: GeminiCredential[]): GeminiCredential[] {
  if (!preferredKeyId) return credentials
  const preferred = credentials.find((credential) => credential.id === preferredKeyId)
  return preferred
    ? [preferred, ...credentials.filter((credential) => credential.id !== preferredKeyId)]
    : credentials
}

async function fetchGemini(
  url: URL,
  apiKey: string,
  init: RequestInit,
  timeoutMs: number
): Promise<GeminiResponse> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        ...init.headers,
        'x-goog-api-key': apiKey
      },
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch (error) {
    throw new GeminiHttpError(
      error instanceof Error ? error.message : 'Gemini tidak dapat dihubungi.',
      0
    )
  }

  const raw = await response.text()
  let payload: GeminiResponse = {}
  try {
    payload = raw ? (JSON.parse(raw) as GeminiResponse) : {}
  } catch {
    // A non-JSON error is represented by the HTTP status below.
  }
  if (!response.ok) {
    throw new GeminiHttpError(
      payload.error?.message || `Gemini merespons HTTP ${response.status}.`,
      response.status
    )
  }
  return payload
}

function canFailOver(error: unknown): boolean {
  return (
    error instanceof GeminiHttpError &&
    (error.statusCode === 0 ||
      error.statusCode === 401 ||
      error.statusCode === 403 ||
      error.statusCode === 429 ||
      error.statusCode >= 500)
  )
}

function failoverReason(error: GeminiHttpError): string {
  if (error.statusCode === 429) return 'kuota atau rate limit tercapai'
  if (error.statusCode === 401 || error.statusCode === 403) return 'key ditolak oleh Gemini'
  if (error.statusCode >= 500) return 'layanan Gemini sementara bermasalah'
  return 'koneksi ke Gemini gagal'
}

export async function testGemini(settings: StudioSettings): Promise<ConnectionResult> {
  const credentials = await getGeminiCredentials()
  if (credentials.length === 0) {
    return {
      ok: false,
      models: [],
      message: 'Tambahkan minimal satu Gemini API key terlebih dahulu.'
    }
  }

  let ready = 0
  for (const credential of credentials) {
    try {
      await fetchGemini(
        new URL(`https://generativelanguage.googleapis.com/v1beta/models/${settings.geminiModel}`),
        credential.apiKey,
        { method: 'GET' },
        12_000
      )
      ready += 1
    } catch {
      // Report the aggregate result without exposing credentials or remote response details.
    }
  }

  return {
    ok: ready > 0,
    models: ready > 0 ? [settings.geminiModel] : [],
    message:
      ready > 0
        ? `${ready} dari ${credentials.length} Gemini API key siap menggunakan ${settings.geminiModel}.`
        : 'Tidak ada Gemini API key yang dapat menggunakan model yang dipilih.'
  }
}

export async function generateWithGemini(
  asset: AssetRecord,
  settings: StudioSettings,
  onProgress: GeminiProgressCallback = () => undefined
): Promise<MetadataDraft> {
  onProgress({
    stage: 'previewing',
    percent: 10,
    message: 'Membuat preview untuk analisis visual.',
    attempt: 1
  })
  const preview = await createAssetPreview(asset.path, { maxWidth: 960, maxHeight: 720 })
  if (!preview.dataUrl) {
    throw new Error(preview.error || 'Preview tidak tersedia untuk dianalisis oleh AI.')
  }

  const match = preview.dataUrl.match(/^data:([^;]+);base64,(.+)$/)
  if (!match) throw new Error('Preview tidak memiliki format gambar yang valid.')

  const credentials = orderedCredentials(await getGeminiCredentials())
  if (credentials.length === 0) {
    throw new Error('Belum ada Gemini API key. Tambahkan key melalui Settings.')
  }

  const prompt = createMetadataPrompt(asset, settings)
  const schema = createMetadataSchema(settings)
  let lastError: Error | null = null

  for (let keyIndex = 0; keyIndex < credentials.length; keyIndex += 1) {
    const credential = credentials[keyIndex]
    for (let responseAttempt = 1; responseAttempt <= 2; responseAttempt += 1) {
      const attempt = keyIndex * 2 + responseAttempt
      onProgress({
        stage: 'requesting',
        percent: Math.min(65, 22 + keyIndex * 10 + responseAttempt * 4),
        message: `Mengirim preview ke ${settings.geminiModel} melalui ${credential.label}.`,
        attempt
      })

      try {
        const response = await fetchGemini(
          new URL(
            `https://generativelanguage.googleapis.com/v1beta/models/${settings.geminiModel}:generateContent`
          ),
          credential.apiKey,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [{ text: prompt }, { inlineData: { mimeType: match[1], data: match[2] } }]
                }
              ],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 4096,
                responseMimeType: 'application/json',
                responseSchema: schema,
                thinkingConfig: { thinkingBudget: 0 }
              }
            })
          },
          5 * 60_000
        )

        onProgress({
          stage: 'parsing',
          percent: 80,
          message: `Memeriksa metadata dari ${credential.label}.`,
          attempt
        })
        const content = response.candidates?.[0]?.content?.parts
          ?.map((part) => part.text || '')
          .join('')
          .trim()
        if (!content) {
          throw new RetryableModelResponseError(
            `Gemini berhenti tanpa metadata (${response.candidates?.[0]?.finishReason ?? 'unknown'}).`
          )
        }
        const draft = parseMetadataResponse(
          content,
          asset,
          settings,
          `gemini:${settings.geminiModel}`
        )
        preferredKeyId = credential.id
        return draft
      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Gemini gagal membuat metadata.')
        if (canFailOver(error)) {
          const typed = error as GeminiHttpError
          const nextCredential = credentials[keyIndex + 1]
          preferredKeyId = nextCredential?.id ?? credential.id
          if (nextCredential) {
            onProgress({
              stage: 'retrying',
              percent: Math.min(72, 36 + keyIndex * 12),
              message: `${credential.label}: ${failoverReason(typed)}. Beralih otomatis ke ${nextCredential.label}.`,
              attempt: attempt + 1
            })
            break
          }
          break
        }

        if (error instanceof RetryableModelResponseError && responseAttempt === 1) {
          onProgress({
            stage: 'retrying',
            percent: 68,
            message: `${error.message} Mencoba ulang pada key yang sama.`,
            attempt: attempt + 1
          })
          continue
        }
        throw lastError
      }
    }
  }

  throw new Error(
    `Semua Gemini API key gagal digunakan. ${lastError?.message ?? 'Periksa key, kuota project, dan koneksi internet.'}`
  )
}
