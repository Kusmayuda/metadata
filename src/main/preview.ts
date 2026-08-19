import { promises as fs } from 'node:fs'
import { extname } from 'node:path'
import { nativeImage } from 'electron'
import { createCanvas, DOMMatrix, ImageData, Path2D } from '@napi-rs/canvas'
import type { AssetPreview } from '../shared/assets'

const MAX_PREVIEW_WIDTH = 1100
const MAX_PREVIEW_HEIGHT = 760

interface PreviewOptions {
  maxWidth?: number
  maxHeight?: number
}

function installCanvasGlobals(): void {
  const globals = globalThis as unknown as Record<string, unknown>
  globals.DOMMatrix ??= DOMMatrix
  globals.ImageData ??= ImageData
  globals.Path2D ??= Path2D
}

async function renderPdfCompatibleAi(
  filePath: string,
  maxWidth: number,
  maxHeight: number
): Promise<string> {
  installCanvasGlobals()
  const bytes = new Uint8Array(await fs.readFile(filePath))
  const header = new TextDecoder('ascii').decode(bytes.slice(0, 5))
  if (header !== '%PDF-') {
    throw new Error('File AI tidak disimpan dengan opsi PDF Compatible File.')
  }

  const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const loadingTask = getDocument({ data: bytes })
  const document = await loadingTask.promise

  try {
    const page = await document.getPage(1)
    try {
      const initial = page.getViewport({ scale: 1 })
      const scale = Math.min(maxWidth / initial.width, maxHeight / initial.height)
      const viewport = page.getViewport({ scale })
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height))
      const context = canvas.getContext('2d')

      await page.render({
        canvas: canvas as unknown as HTMLCanvasElement,
        canvasContext: context as unknown as CanvasRenderingContext2D,
        viewport
      }).promise

      return canvas.toDataURL('image/png')
    } finally {
      page.cleanup()
    }
  } finally {
    await loadingTask.destroy()
  }
}

export async function createAssetPreview(
  filePath: string,
  options: PreviewOptions = {}
): Promise<AssetPreview> {
  const extension = extname(filePath).toLocaleLowerCase()
  const maxWidth = options.maxWidth ?? MAX_PREVIEW_WIDTH
  const maxHeight = options.maxHeight ?? MAX_PREVIEW_HEIGHT

  try {
    if (extension === '.ai') {
      return {
        dataUrl: await renderPdfCompatibleAi(filePath, maxWidth, maxHeight),
        error: null
      }
    }

    if (extension === '.eps') {
      return {
        dataUrl: null,
        error: 'Preview EPS memerlukan adapter Ghostscript yang belum terpasang.'
      }
    }

    if (['.mp4', '.mov', '.m4v', '.avi', '.mkv', '.webm'].includes(extension)) {
      return {
        dataUrl: null,
        error: 'Preview video memerlukan adapter FFmpeg yang belum terpasang.'
      }
    }

    const thumbnail = await nativeImage.createThumbnailFromPath(filePath, {
      width: maxWidth,
      height: maxHeight
    })
    if (thumbnail.isEmpty()) {
      return { dataUrl: null, error: 'Format ini tidak dapat dirender oleh sistem.' }
    }
    return { dataUrl: thumbnail.toDataURL(), error: null }
  } catch (error) {
    return {
      dataUrl: null,
      error: error instanceof Error ? error.message : 'Preview gagal dibuat.'
    }
  }
}
