import { promises as fs } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { app, safeStorage } from 'electron'
import {
  aiProviders,
  geminiModels,
  MAX_KEYWORDS_PER_ASSET,
  marketplaceIds,
  type GeminiKeySummary,
  type MetadataDraft,
  type StudioSettings
} from '../shared/assets'
import { getMarketplaceProfile } from '../shared/marketplaces'

interface StoredGeminiKey {
  id: string
  lastFour: string
  encryptedValue: string
}

export interface GeminiCredential {
  id: string
  label: string
  apiKey: string
}

interface StudioData {
  settings: StudioSettings
  drafts: Record<string, MetadataDraft>
  geminiKeys: StoredGeminiKey[]
}

const defaultSettings: StudioSettings = {
  aiProvider: 'ollama',
  marketplace: 'adobe-stock',
  ollamaUrl: 'http://127.0.0.1:11434',
  ollamaModel: 'qwen3-vl:2b',
  geminiModel: 'gemini-2.5-flash',
  metadataLanguage: 'en',
  keywordCount: 35
}

let cachedData: StudioData | null = null

function normalizeKeywords(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const normalized: string[] = []

  for (const keyword of value) {
    if (typeof keyword !== 'string') continue
    const trimmed = keyword.trim()
    const key = trimmed.toLocaleLowerCase()
    if (!trimmed || seen.has(key)) continue
    seen.add(key)
    normalized.push(trimmed)
    if (normalized.length >= MAX_KEYWORDS_PER_ASSET) break
  }

  return normalized
}

function dataPath(): string {
  return join(app.getPath('userData'), 'studio-data.json')
}

function normalizeSettings(value: Partial<StudioSettings> = {}): StudioSettings {
  const marketplace = marketplaceIds.includes(value.marketplace as (typeof marketplaceIds)[number])
    ? (value.marketplace as StudioSettings['marketplace'])
    : defaultSettings.marketplace
  const profile = getMarketplaceProfile(marketplace)
  const keywordCount = Number.isFinite(value.keywordCount)
    ? Math.round(value.keywordCount as number)
    : profile.recommendedKeywords

  return {
    aiProvider: aiProviders.includes(value.aiProvider as (typeof aiProviders)[number])
      ? (value.aiProvider as StudioSettings['aiProvider'])
      : defaultSettings.aiProvider,
    marketplace,
    ollamaUrl: (value.ollamaUrl || defaultSettings.ollamaUrl).replace(/\/$/, ''),
    ollamaModel: (value.ollamaModel || defaultSettings.ollamaModel).trim(),
    geminiModel: geminiModels.includes(value.geminiModel as (typeof geminiModels)[number])
      ? (value.geminiModel as StudioSettings['geminiModel'])
      : defaultSettings.geminiModel,
    metadataLanguage: profile.requiresEnglish
      ? 'en'
      : value.metadataLanguage === 'id'
        ? 'id'
        : 'en',
    keywordCount: Math.min(profile.maxKeywords, Math.max(profile.minKeywords, keywordCount))
  }
}

function normalizeDrafts(
  value: Record<string, MetadataDraft> | undefined
): Record<string, MetadataDraft> {
  return Object.fromEntries(
    Object.entries(value ?? {}).map(([id, draft]) => [
      id,
      {
        ...draft,
        keywords: normalizeKeywords(draft.keywords),
        marketplace: marketplaceIds.includes(draft.marketplace as (typeof marketplaceIds)[number])
          ? draft.marketplace
          : null
      }
    ])
  )
}

function normalizeData(value: Partial<StudioData>): StudioData {
  return {
    settings: normalizeSettings(value.settings),
    drafts: normalizeDrafts(value.drafts),
    geminiKeys: Array.isArray(value.geminiKeys)
      ? value.geminiKeys.filter(
          (key) =>
            key &&
            typeof key.id === 'string' &&
            typeof key.lastFour === 'string' &&
            typeof key.encryptedValue === 'string'
        )
      : []
  }
}

async function readData(): Promise<StudioData> {
  if (cachedData) return cachedData
  try {
    const parsed = JSON.parse(await fs.readFile(dataPath(), 'utf8')) as Partial<StudioData>
    cachedData = normalizeData(parsed)
  } catch {
    cachedData = normalizeData({})
  }
  return cachedData
}

async function writeData(data: StudioData): Promise<void> {
  const destination = dataPath()
  await fs.mkdir(dirname(destination), { recursive: true })
  const temporary = `${destination}.tmp`
  await fs.writeFile(temporary, JSON.stringify(data, null, 2), 'utf8')
  await fs.rename(temporary, destination)
  cachedData = data
}

export async function getSettings(): Promise<StudioSettings> {
  return { ...(await readData()).settings }
}

export async function saveSettings(settings: StudioSettings): Promise<StudioSettings> {
  const data = await readData()
  const normalized = normalizeSettings(settings)
  await writeData({ ...data, settings: normalized })
  return normalized
}

function summarizeKeys(keys: StoredGeminiKey[]): GeminiKeySummary[] {
  return keys.map((key, index) => ({
    id: key.id,
    label: `Key ${index + 1} · ••••${key.lastFour}`
  }))
}

export async function getGeminiKeySummaries(): Promise<GeminiKeySummary[]> {
  return summarizeKeys((await readData()).geminiKeys)
}

export async function addGeminiKey(apiKey: string): Promise<GeminiKeySummary[]> {
  const normalized = apiKey.trim()
  if (normalized.length < 20 || normalized.length > 200 || /\s/.test(normalized)) {
    throw new Error('Format Gemini API key tidak valid.')
  }
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Enkripsi sistem Windows belum tersedia; API key tidak disimpan.')
  }

  const data = await readData()
  const id = createHash('sha256').update(normalized).digest('hex').slice(0, 16)
  if (data.geminiKeys.some((key) => key.id === id)) {
    throw new Error('API key ini sudah tersimpan.')
  }

  const stored: StoredGeminiKey = {
    id,
    lastFour: normalized.slice(-4),
    encryptedValue: safeStorage.encryptString(normalized).toString('base64')
  }
  const geminiKeys = [...data.geminiKeys, stored]
  await writeData({ ...data, geminiKeys })
  return summarizeKeys(geminiKeys)
}

export async function removeGeminiKey(keyId: string): Promise<GeminiKeySummary[]> {
  const data = await readData()
  const geminiKeys = data.geminiKeys.filter((key) => key.id !== keyId)
  await writeData({ ...data, geminiKeys })
  return summarizeKeys(geminiKeys)
}

export async function getGeminiCredentials(): Promise<GeminiCredential[]> {
  if (!safeStorage.isEncryptionAvailable()) return []
  const keys = (await readData()).geminiKeys
  return keys.flatMap((key, index) => {
    try {
      return [
        {
          id: key.id,
          label: `Key ${index + 1} · ••••${key.lastFour}`,
          apiKey: safeStorage.decryptString(Buffer.from(key.encryptedValue, 'base64'))
        }
      ]
    } catch {
      return []
    }
  })
}

export async function getDrafts(assetIds: string[]): Promise<Record<string, MetadataDraft>> {
  const drafts = (await readData()).drafts
  return Object.fromEntries(assetIds.flatMap((id) => (drafts[id] ? [[id, drafts[id]]] : [])))
}

export async function saveDraft(draft: MetadataDraft): Promise<MetadataDraft> {
  const data = await readData()
  const normalized: MetadataDraft = {
    ...draft,
    title: draft.title.trim(),
    description: draft.description.trim(),
    keywords: normalizeKeywords(draft.keywords),
    updatedAt: new Date().toISOString()
  }
  await writeData({ ...data, drafts: { ...data.drafts, [draft.assetId]: normalized } })
  return normalized
}
