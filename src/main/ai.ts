import type { AssetRecord, ConnectionResult, MetadataDraft, StudioSettings } from '../shared/assets'
import { generateWithGemini, testGemini, type GeminiProgressUpdate } from './gemini'
import { generateWithOllama, testOllama } from './ollama'

export type AiProgressCallback = (update: GeminiProgressUpdate) => void

export function testAiProvider(settings: StudioSettings): Promise<ConnectionResult> {
  return settings.aiProvider === 'gemini' ? testGemini(settings) : testOllama(settings)
}

export function generateWithAiProvider(
  asset: AssetRecord,
  settings: StudioSettings,
  onProgress: AiProgressCallback
): Promise<MetadataDraft> {
  return settings.aiProvider === 'gemini'
    ? generateWithGemini(asset, settings, onProgress)
    : generateWithOllama(asset, settings, onProgress)
}
