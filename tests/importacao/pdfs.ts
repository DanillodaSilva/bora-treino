import { PDFDocument, StandardFonts } from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs'
import type { Pdfjs } from '@/importacao/extrairTexto'

export const pdfjsNode = pdfjs as unknown as Pdfjs

export async function pdfDeTexto(linhas: string[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  const fonte = await doc.embedFont(StandardFonts.Helvetica)
  const pagina = doc.addPage([595.28, 841.89])
  linhas.forEach((l, i) => pagina.drawText(l, { x: 50, y: 790 - i * 18, size: 11, font: fonte }))
  return doc.save()
}

export async function achatar(bytes: Uint8Array): Promise<Uint8Array> {
  const doc = await PDFDocument.load(bytes)
  doc.getForm().flatten()
  return doc.save()
}
