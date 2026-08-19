import type { AssetRecord, MetadataDraft, StudioSettings } from '../shared/assets'
import { getEffectiveKeywordCount, getMarketplaceProfile } from '../shared/marketplaces'

export class RetryableModelResponseError extends Error {}

export function createMetadataSchema(settings: StudioSettings): Record<string, unknown> {
  const keywordCount = getEffectiveKeywordCount(settings)
  return {
    type: 'object',
    additionalProperties: false,
    properties: {
      title: { type: 'string' },
      description: { type: 'string' },
      keywords: {
        type: 'array',
        minItems: keywordCount,
        maxItems: keywordCount,
        items: { type: 'string' }
      }
    },
    required: ['title', 'description', 'keywords']
  }
}

export function createMetadataPrompt(asset: AssetRecord, settings: StudioSettings): string {
  const profile = getMarketplaceProfile(settings.marketplace)
  const keywordCount = getEffectiveKeywordCount(settings)
  const language =
    profile.requiresEnglish || settings.metadataLanguage === 'en' ? 'English' : 'Indonesian'
  return [
    '/no_think',
    'Return the JSON immediately without explanations or reasoning.',
    `Analyze this visual asset for ${profile.label}.`,
    `Write a title of at most ${profile.titleMax} characters, a factual description of at most ${profile.descriptionMax} characters, and exactly ${keywordCount} relevant keywords in ${language}.`,
    `The first ${profile.priorityKeywordCount} keywords must contain the strongest visible search concepts.`,
    'Keep every keyword to three words or fewer and order keywords by relevance.',
    'Be factual. Do not invent brands, identities, locations, text, or copyrighted characters.',
    'Do not repeat keywords or include irrelevant keyword stuffing.',
    ...profile.promptRules,
    `The filename is ${asset.name}.`,
    'Return only one JSON object matching the requested schema.'
  ].join('\n')
}

function keywordIsAllowed(keyword: string, settings: StudioSettings): boolean {
  const normalized = keyword.toLocaleLowerCase()
  if (settings.marketplace === 'freepik') {
    return !/^(ai|eps|svg|illustrator|adobe illustrator|file format)$/.test(normalized)
  }
  if (settings.marketplace === 'vecteezy') {
    return !/^(ai|ai generated|generative ai|eps|svg|file format|content type)$/.test(normalized)
  }
  return true
}

export function parseMetadataResponse(
  content: string,
  asset: AssetRecord,
  settings: StudioSettings,
  provider: string
): MetadataDraft {
  const withoutFence = content
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
  const firstBrace = withoutFence.indexOf('{')
  const lastBrace = withoutFence.lastIndexOf('}')
  if (firstBrace < 0 || lastBrace <= firstBrace) {
    throw new RetryableModelResponseError('Respons berhenti sebelum objek JSON selesai.')
  }

  let parsed: Partial<{ title: unknown; description: unknown; keywords: unknown }>
  try {
    parsed = JSON.parse(withoutFence.slice(firstBrace, lastBrace + 1)) as typeof parsed
  } catch {
    throw new RetryableModelResponseError('JSON dari AI belum lengkap atau tidak valid.')
  }

  if (
    typeof parsed.title !== 'string' ||
    typeof parsed.description !== 'string' ||
    !Array.isArray(parsed.keywords)
  ) {
    throw new RetryableModelResponseError('Struktur metadata dari AI tidak valid.')
  }

  const profile = getMarketplaceProfile(settings.marketplace)
  const keywordCount = getEffectiveKeywordCount(settings)
  const keywords = [
    ...new Set(
      parsed.keywords
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim().toLocaleLowerCase())
        .filter(Boolean)
        .filter((value) => keywordIsAllowed(value, settings))
    )
  ].slice(0, keywordCount)

  if (!parsed.title.trim() || !parsed.description.trim() || keywords.length < profile.minKeywords) {
    throw new RetryableModelResponseError(
      `AI belum menghasilkan metadata lengkap untuk ${profile.label}.`
    )
  }

  return {
    assetId: asset.id,
    filePath: asset.path,
    title: parsed.title.trim().slice(0, profile.titleMax),
    description: parsed.description.trim().slice(0, profile.descriptionMax),
    keywords,
    status: 'generated',
    provider,
    marketplace: settings.marketplace,
    updatedAt: new Date().toISOString(),
    error: null
  }
}
