import negrito from 'pdfjs-dist/standard_fonts/LiberationSans-Bold.ttf?url'
import normal from 'pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf?url'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'

const FONTES: Record<string, string> = {
  'LiberationSans-Regular.ttf': normal,
  'LiberationSans-Bold.ttf': negrito,
}
const ESCALA_MAXIMA = 2

class FontesDoBora {
  async fetch({ filename }: { filename: string }): Promise<Uint8Array> {
    const url = FONTES[filename]
    if (!url) throw new Error('Fonte fora do relatório.')
    return new Uint8Array(await (await fetch(url)).arrayBuffer())
  }
}

export interface PaginaPronta {
  url: string
  largura: number
  altura: number
}

export async function desenharPaginas(
  bytes: Uint8Array,
  larguraNaTela: number,
): Promise<PaginaPronta[]> {
  GlobalWorkerOptions.workerSrc = worker
  const tarefa = getDocument({
    data: new Uint8Array(bytes),
    disableFontFace: true,
    useSystemFonts: false,
    useWorkerFetch: false,
    standardFontDataUrl: 'fontes/',
    BinaryDataFactory: FontesDoBora,
    verbosity: 0,
  })
  try {
    const doc = await tarefa.promise
    const prontas: PaginaPronta[] = []
    const nitidez = Math.min(ESCALA_MAXIMA, window.devicePixelRatio || 1)
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n)
      const inteira = pagina.getViewport({ scale: 1 })
      const viewport = pagina.getViewport({ scale: (larguraNaTela / inteira.width) * nitidez })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await pagina.render({ canvas, viewport }).promise
      const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok))
      if (!blob) throw new Error('Página sem imagem.')
      prontas.push({
        url: URL.createObjectURL(blob),
        largura: canvas.width,
        altura: canvas.height,
      })
    }
    return prontas
  } finally {
    await tarefa.destroy()
  }
}

export function soltarPaginas(paginas: PaginaPronta[]) {
  for (const p of paginas) URL.revokeObjectURL(p.url)
}
