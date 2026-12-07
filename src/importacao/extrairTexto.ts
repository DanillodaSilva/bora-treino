export interface ItemTexto {
  str: string
  x: number
  y: number
  largura: number
}

export interface PaginaTexto {
  largura: number
  altura: number
  itens: ItemTexto[]
}

export class ErroImportacao extends Error {
  readonly codigo: 'senha' | 'grande' | 'paginas' | 'imagem' | 'invalido'
  constructor(codigo: ErroImportacao['codigo'], mensagem: string) {
    super(mensagem)
    this.codigo = codigo
    this.name = 'ErroImportacao'
  }
}

export const MENSAGENS = {
  senha: 'Esse PDF tem senha. Abra no leitor, salve sem senha e importe de novo.',
  grande: 'Esse PDF passa de 15 MB. Use um arquivo menor.',
  paginas: 'Esse PDF tem mais de 30 páginas. Use um arquivo menor.',
  imagem:
    'Esse PDF é uma imagem (escaneado) e não dá para ler o texto. Use o modelo do Bora ou monte a ficha na mão.',
  invalido: 'Não deu para abrir esse arquivo. Confira se é um PDF.',
} as const

export const LIMITE_BYTES = 15 * 1024 * 1024
export const LIMITE_PAGINAS = 30

interface ConteudoTexto {
  items: unknown[]
}

interface PaginaPdfjs {
  getViewport(o: { scale: number }): { width: number; height: number }
  getTextContent(): Promise<ConteudoTexto>
}

interface DocumentoPdfjs {
  numPages: number
  getPage(n: number): Promise<PaginaPdfjs>
}

export interface Pdfjs {
  getDocument(o: Record<string, unknown>): {
    promise: Promise<DocumentoPdfjs>
    destroy(): Promise<void>
  }
}

export async function carregarPdfjsNavegador(): Promise<Pdfjs> {
  const [pdfjs, worker] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ])
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs as unknown as Pdfjs
}

function ehItem(i: unknown): i is { str: string; transform: number[]; width: number } {
  return typeof i === 'object' && i !== null && 'str' in i && 'transform' in i
}

export async function extrairPaginas(bytes: Uint8Array, pdfjs: Pdfjs): Promise<PaginaTexto[]> {
  const tarefa = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    isEvalSupported: false,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: false,
    verbosity: 0,
  })
  let doc: DocumentoPdfjs
  try {
    doc = await tarefa.promise
  } catch (e) {
    if (e instanceof Error && e.name === 'PasswordException') {
      throw new ErroImportacao('senha', MENSAGENS.senha)
    }
    throw new ErroImportacao('invalido', MENSAGENS.invalido)
  }
  try {
    if (doc.numPages > LIMITE_PAGINAS) throw new ErroImportacao('paginas', MENSAGENS.paginas)
    const paginas: PaginaTexto[] = []
    for (let n = 1; n <= doc.numPages; n++) {
      const pagina = await doc.getPage(n)
      const { width, height } = pagina.getViewport({ scale: 1 })
      const conteudo = await pagina.getTextContent()
      const itens = conteudo.items
        .filter(ehItem)
        .filter((i) => i.str.trim() !== '')
        .map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], largura: i.width }))
      paginas.push({ largura: width, altura: height, itens })
    }
    return paginas
  } finally {
    await tarefa.destroy()
  }
}

export function agruparLinhas(itens: ItemTexto[], tolerancia: number): ItemTexto[][] {
  const ordenados = [...itens].sort((a, b) => b.y - a.y || a.x - b.x)
  const linhas: { y: number; itens: ItemTexto[] }[] = []
  for (const item of ordenados) {
    const linha = linhas.find((l) => Math.abs(l.y - item.y) <= tolerancia)
    if (linha) linha.itens.push(item)
    else linhas.push({ y: item.y, itens: [item] })
  }
  return linhas.sort((a, b) => b.y - a.y).map((l) => l.itens.sort((a, b) => a.x - b.x))
}

export function textoDaLinha(itens: ItemTexto[]): string {
  let texto = ''
  let fim = -Infinity
  for (const i of itens) {
    const separa = texto && i.x - fim > 1.5 && !texto.endsWith(' ') && !i.str.startsWith(' ')
    texto += (separa ? ' ' : '') + i.str
    fim = i.x + i.largura
  }
  return texto.replace(/\s+/g, ' ').trim()
}

export function linhasDoDocumento(paginas: PaginaTexto[], tolerancia = 2): string[] {
  return paginas
    .flatMap((p) => agruparLinhas(p.itens, tolerancia).map(textoDaLinha))
    .filter(Boolean)
}
