import { MAX_KEYWORDS_PER_ASSET, type MarketplaceId, type StudioSettings } from './assets'

export interface MarketplaceProfile {
  id: MarketplaceId
  label: string
  summary: string
  titleMax: number
  descriptionMax: number
  minKeywords: number
  maxKeywords: number
  recommendedKeywords: number
  priorityKeywordCount: number
  requiresEnglish: boolean
  promptRules: string[]
  note: string
}

export const marketplaceProfiles: MarketplaceProfile[] = [
  {
    id: 'adobe-stock',
    label: 'Adobe Stock',
    summary: 'Judul ringkas · 5–49 keyword',
    titleMax: 70,
    descriptionMax: 240,
    minKeywords: 5,
    maxKeywords: 49,
    recommendedKeywords: 35,
    priorityKeywordCount: 10,
    requiresEnglish: false,
    promptRules: [
      'Keep the title concise and ideally below 70 characters.',
      'Place the ten most important search keywords first.',
      'Do not use brands, artist names, real people names, or copyrighted characters.'
    ],
    note: 'Mengikuti panduan Adobe: judul ideal di bawah 70 karakter dan keyword terpenting ditempatkan di awal.'
  },
  {
    id: 'shutterstock',
    label: 'Shutterstock',
    summary: 'Judul faktual · 7–49 keyword',
    titleMax: 200,
    descriptionMax: 240,
    minKeywords: 7,
    maxKeywords: MAX_KEYWORDS_PER_ASSET,
    recommendedKeywords: 40,
    priorityKeywordCount: 10,
    requiresEnglish: true,
    promptRules: [
      'Write a factual commercial title as a natural sentence of at least five words.',
      'Avoid special characters and subjective or promotional claims.',
      'Do not include trademarks in commercial metadata.'
    ],
    note: 'Profil komersial Shutterstock dengan batas aplikasi maksimum 49 keyword relevan.'
  },
  {
    id: 'miricanvas',
    label: 'MiriCanvas',
    summary: 'Nama konten · 5–30 keyword',
    titleMax: 80,
    descriptionMax: 240,
    minKeywords: 5,
    maxKeywords: 30,
    recommendedKeywords: 20,
    priorityKeywordCount: 8,
    requiresEnglish: false,
    promptRules: [
      'Write a clear content name that describes the visible subject and intended design use.',
      'Include visual style, theme, and practical use cases only when they are evident.',
      'Do not include brands or unsupported claims.'
    ],
    note: 'MiriCanvas tidak mempublikasikan batas keyword lengkap; aplikasi memakai profil konservatif untuk nama konten dan pencarian.'
  },
  {
    id: 'freepik',
    label: 'Freepik',
    summary: 'Judul SEO ringkas · 5–49 tag',
    titleMax: 70,
    descriptionMax: 240,
    minKeywords: 5,
    maxKeywords: MAX_KEYWORDS_PER_ASSET,
    recommendedKeywords: 25,
    priorityKeywordCount: 10,
    requiresEnglish: true,
    promptRules: [
      'Write a short descriptive title with the main search concept near the beginning.',
      'Prefer English singular keywords and useful compound phrases.',
      'Do not use file-format or software tags such as AI, EPS, SVG, or Illustrator.'
    ],
    note: 'Profil Freepik dibatasi aplikasi hingga 49 tag; sekitar 20–25 direkomendasikan, tanpa nama format atau software.'
  },
  {
    id: 'vecteezy',
    label: 'Vecteezy',
    summary: 'Judul ≤100 · 5–49 keyword',
    titleMax: 100,
    descriptionMax: 240,
    minKeywords: 5,
    maxKeywords: MAX_KEYWORDS_PER_ASSET,
    recommendedKeywords: 25,
    priorityKeywordCount: 5,
    requiresEnglish: true,
    promptRules: [
      'Use a factual, succinct, professional title under 100 characters.',
      'Put the five most important keywords first and prefer singular English terms.',
      'Do not use brands, file types, content types, or AI-generated labels as keywords.'
    ],
    note: 'Profil Vecteezy: 20–30 keyword direkomendasikan, lima terpenting di awal, dan batas aplikasi 49.'
  },
  {
    id: 'depositphotos',
    label: 'Depositphotos',
    summary: 'Metadata faktual · 5–49 keyword',
    titleMax: 100,
    descriptionMax: 240,
    minKeywords: 5,
    maxKeywords: MAX_KEYWORDS_PER_ASSET,
    recommendedKeywords: 30,
    priorityKeywordCount: 10,
    requiresEnglish: true,
    promptRules: [
      'Make the title describe the main visible subject.',
      'Ensure the description corresponds exactly to the content.',
      'Use only relevant keywords and do not include logos, trademarks, or copyrighted properties.'
    ],
    note: 'Depositphotos mewajibkan atribusi Inggris dan metadata relevan; batas angka memakai profil stock konservatif.'
  }
]

export function getMarketplaceProfile(id: MarketplaceId): MarketplaceProfile {
  return marketplaceProfiles.find((profile) => profile.id === id) ?? marketplaceProfiles[0]
}

export function getEffectiveKeywordCount(settings: StudioSettings): number {
  const profile = getMarketplaceProfile(settings.marketplace)
  return Math.min(
    MAX_KEYWORDS_PER_ASSET,
    profile.maxKeywords,
    Math.max(profile.minKeywords, Math.round(settings.keywordCount))
  )
}
