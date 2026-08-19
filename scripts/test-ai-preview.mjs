import { promises as fs } from 'node:fs'
import { createCanvas, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas'

globalThis.DOMMatrix ??= DOMMatrix
globalThis.ImageData ??= ImageData
globalThis.Path2D ??= Path2D

const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
const input = process.argv[2]

if (!input) throw new Error('Berikan path file AI PDF-compatible.')

const bytes = new Uint8Array(await fs.readFile(input))
const loadingTask = getDocument({ data: bytes })
const document = await loadingTask.promise
const page = await document.getPage(1)
const initial = page.getViewport({ scale: 1 })
const scale = Math.min(1100 / initial.width, 760 / initial.height)
const viewport = page.getViewport({ scale })
const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
const context = canvas.getContext('2d')

await page.render({
  canvas: canvas,
  canvasContext: context,
  viewport
}).promise

const png = canvas.toBuffer('image/png')
console.log(
  JSON.stringify({
    pages: document.numPages,
    width: canvas.width,
    height: canvas.height,
    pngBytes: png.length
  })
)

page.cleanup()
await loadingTask.destroy()
