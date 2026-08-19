import { promises as fs } from 'node:fs'
import { dialog } from 'electron'
import type { ExportFormat, ExportItem, ExportResult } from '../shared/assets'

function csvCell(value: string): string {
  return `"${value.replaceAll('"', '""')}"`
}

export async function exportMetadata(
  format: ExportFormat,
  items: ExportItem[]
): Promise<ExportResult> {
  const usableItems = items.filter(
    (item) => item.draft.title || item.draft.description || item.draft.keywords.length > 0
  )
  if (usableItems.length === 0) throw new Error('Belum ada metadata yang dapat diekspor.')

  const selection = await dialog.showSaveDialog({
    title: 'Export metadata',
    defaultPath: `metadata-export.${format}`,
    filters: [
      format === 'csv'
        ? { name: 'CSV Metadata', extensions: ['csv'] }
        : { name: 'JSON Metadata', extensions: ['json'] }
    ]
  })
  if (selection.canceled || !selection.filePath) {
    return { canceled: true, filePath: null, count: 0 }
  }

  const content =
    format === 'json'
      ? JSON.stringify(usableItems, null, 2)
      : [
          ['Filename', 'Title', 'Description', 'Keywords'].map(csvCell).join(','),
          ...usableItems.map((item) =>
            [
              item.fileName,
              item.draft.title,
              item.draft.description,
              item.draft.keywords.join(', ')
            ]
              .map(csvCell)
              .join(',')
          )
        ].join('\r\n')

  await fs.writeFile(selection.filePath, format === 'csv' ? `\uFEFF${content}` : content, 'utf8')
  return { canceled: false, filePath: selection.filePath, count: usableItems.length }
}
