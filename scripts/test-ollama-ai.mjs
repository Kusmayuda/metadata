import { promises as fs } from 'node:fs'
import { createCanvas, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas'

globalThis.DOMMatrix ??= DOMMatrix
globalThis.ImageData ??= ImageData
globalThis.Path2D ??= Path2D

const filePath = process.argv[2]
if (!filePath) throw new Error('Berikan path file AI PDF-compatible.')

const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
const loadingTask = getDocument({ data: new Uint8Array(await fs.readFile(filePath)) })
const document = await loadingTask.promise
const page = await document.getPage(1)
const initial = page.getViewport({ scale: 1 })
const scale = Math.min(720 / initial.width, 512 / initial.height)
const viewport = page.getViewport({ scale })
const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
const context = canvas.getContext('2d')

await page.render({ canvas, canvasContext: context, viewport }).promise
const image = canvas.toBuffer('image/png').toString('base64')
page.cleanup()
await loadingTask.destroy()

const schema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    title: { type: 'string', maxLength: 100 },
    description: { type: 'string', maxLength: 240 },
    keywords: {
      type: 'array',
      minItems: 35,
      maxItems: 35,
      uniqueItems: true,
      items: { type: 'string', maxLength: 40 }
    }
  },
  required: ['title', 'description', 'keywords']
}

const response = await fetch('http://127.0.0.1:11434/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    model: 'qwen3-vl:2b',
    stream: false,
    think: false,
    format: schema,
    options: { temperature: 0, num_ctx: 4096, num_predict: 640 },
    messages: [
      {
        role: 'user',
        content: [
          '/no_think',
          'Return the JSON immediately without explanations or reasoning.',
          'Analyze this visual asset for a commercial microstock marketplace.',
          'Write a concise title, a factual description of at most 240 characters, and exactly 35 relevant keywords in English.',
          'Keep every keyword to three words or fewer.',
          'Be factual. Do not invent brands, people, locations, or copyrighted characters.',
          'Put the most important keywords first and do not repeat keywords.',
          'Return only one JSON object matching the requested schema.'
        ].join('\n'),
        images: [image]
      }
    ]
  }),
  signal: AbortSignal.timeout(10 * 60_000)
})

const result = await response.json()
if (!response.ok) throw new Error(result.error || `HTTP ${response.status}`)
const content = result.message?.content || result.message?.thinking
if (!content) {
  console.log(JSON.stringify(result, null, 2))
  throw new Error('Ollama mengembalikan content kosong.')
}
const metadata = JSON.parse(content)
console.log(
  JSON.stringify({ model: result.model, metadata, totalDuration: result.total_duration }, null, 2)
)
