import { SITE } from '@/lib/links'

export const LARGURA = 1080
export const ALTURA = 1920
export const MARGEM = 72
export const VAO = 24
export const ALTURA_BLOCO = 280

export const FUNDO = '#F97316'
export const CLARO = '#FFE6D5'
export const TEXTO = '#1C0A00'
const FONTE = "'Plus Jakarta Sans Variable', sans-serif"

export async function carregarFonte(): Promise<void> {
  await document.fonts.load(`800 120px ${FONTE}`)
  await document.fonts.ready
}

export function carregarImagem(base64: string): Promise<HTMLImageElement> {
  const imagem = new Image()
  imagem.src = `data:image/png;base64,${base64}`
  return imagem.decode().then(() => imagem)
}

export function novaImagem(): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = LARGURA
  canvas.height = ALTURA
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas indisponível')
  ctx.fillStyle = FUNDO
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = TEXTO
  return { canvas, ctx }
}

export function escrever(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  tamanho: number,
  peso: number,
  larguraMax = LARGURA - 2 * MARGEM,
  minimo = 24,
) {
  let atual = tamanho
  do {
    ctx.font = `${peso} ${atual}px ${FONTE}`
    if (ctx.measureText(texto).width <= larguraMax) break
    atual -= 2
  } while (atual > minimo)
  const letras = [...texto]
  let cabe = texto
  while (letras.length && ctx.measureText(cabe).width > larguraMax) {
    letras.pop()
    cabe = `${letras.join('').trimEnd()}…`
  }
  ctx.fillText(cabe, x, y)
}

export function desenharBloco(
  ctx: CanvasRenderingContext2D,
  { valor, rotulo }: { valor: string; rotulo: string },
  x: number,
  y: number,
  largura: number,
  altura = ALTURA_BLOCO,
) {
  ctx.fillStyle = CLARO
  ctx.beginPath()
  ctx.roundRect(x, y, largura, altura, 48)
  ctx.fill()
  ctx.fillStyle = TEXTO
  escrever(ctx, valor, x + largura / 2, y + 160, 136, 800, largura - 64)
  escrever(ctx, rotulo, x + largura / 2, y + 226, 42, 600, largura - 48)
}

export function escreverRodape(ctx: CanvasRenderingContext2D) {
  escrever(ctx, new URL(SITE).host, LARGURA / 2, 1820, 40, 600)
}

export function paraPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error('PNG vazio'))), 'image/png'),
  )
}
