import { capiEmPng } from '@/app/capiPng'
import { nomeDoMes } from '@/dominio/datas'
import { fmtInteiro, numeroPeso } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import type { ResumoMes } from '@/dominio/resumoMes'
import { SITE } from '@/lib/links'
import { compartilharImagem } from '@/nativo/arquivos'
import type { ItensEquipados } from '@/tipos'

export const LARGURA = 1080
export const ALTURA = 1920
const MARGEM = 72
const VAO = 24
const LADO_CAPI = 520
const NOME_MAX = 18

const FUNDO = '#F97316'
const CLARO = '#FFE6D5'
const TEXTO = '#1C0A00'
const FONTE = "'Plus Jakarta Sans Variable', sans-serif"

type CapiDoResumo = { nome: string; itens: ItensEquipados }

export function cortarNome(nome: string): string {
  const letras = [...nome.trim()]
  return letras.length <= NOME_MAX
    ? letras.join('')
    : `${letras
        .slice(0, NOME_MAX - 1)
        .join('')
        .trimEnd()}…`
}

export function numerosDaImagem(r: ResumoMes): { valor: string; rotulo: string }[] {
  const escolher = (n: number, um: string, varios: string) => (n === 1 ? um : varios)
  return [
    { valor: fmtInteiro(r.treinos), rotulo: escolher(r.treinos, 'treino', 'treinos') },
    {
      valor: numeroPeso(r.toneladas),
      rotulo: escolher(r.toneladas, 'tonelada', 'toneladas'),
    },
    {
      valor: fmtInteiro(r.totalRecordes),
      rotulo: escolher(r.totalRecordes, 'recorde', 'recordes'),
    },
    {
      valor: fmtInteiro(r.semanas),
      rotulo: escolher(r.semanas, 'semana seguida', 'semanas seguidas'),
    },
  ]
}

export function textoCompartilhar(r: ResumoMes): string {
  const [treinos, toneladas] = numerosDaImagem(r)
  return r.volumeKg > 0
    ? `Meu mês no Bora: ${treinos.valor} ${treinos.rotulo} e ${toneladas.valor} ${toneladas.rotulo} ${r.toneladas === 1 ? 'levantada' : 'levantadas'}.`
    : `Meu mês no Bora: ${treinos.valor} ${treinos.rotulo}.`
}

function carregarImagem(base64: string): Promise<HTMLImageElement> {
  const imagem = new Image()
  imagem.src = `data:image/png;base64,${base64}`
  return imagem.decode().then(() => imagem)
}

function escrever(
  ctx: CanvasRenderingContext2D,
  texto: string,
  x: number,
  y: number,
  tamanho: number,
  peso: number,
  larguraMax = LARGURA - 2 * MARGEM,
) {
  let atual = tamanho
  do {
    ctx.font = `${peso} ${atual}px ${FONTE}`
    if (ctx.measureText(texto).width <= larguraMax) break
    atual -= 2
  } while (atual > 24)
  ctx.fillText(texto, x, y)
}

export async function desenharResumo(r: ResumoMes, capi: CapiDoResumo): Promise<Blob> {
  const [png] = await Promise.all([
    capiEmPng(
      {
        estagio: r.capi.depois.estagio,
        humor: 'orgulhosa',
        nome: capi.nome,
        itens: capi.itens,
      },
      LADO_CAPI,
    ),
    document.fonts.load(`800 120px ${FONTE}`),
  ])
  await document.fonts.ready

  const canvas = document.createElement('canvas')
  canvas.width = LARGURA
  canvas.height = ALTURA
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas indisponível')
  const meio = LARGURA / 2

  ctx.fillStyle = FUNDO
  ctx.fillRect(0, 0, LARGURA, ALTURA)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = TEXTO
  escrever(ctx, `Meu ${nomeDoMes(r.inicio)} no Bora`, meio, 190, 84, 800)

  ctx.fillStyle = CLARO
  ctx.beginPath()
  ctx.arc(meio, 570, 310, 0, Math.PI * 2)
  ctx.fill()
  if (png)
    ctx.drawImage(
      await carregarImagem(png),
      meio - LADO_CAPI / 2,
      570 - LADO_CAPI / 2,
      LADO_CAPI,
      LADO_CAPI,
    )
  ctx.fillStyle = TEXTO
  escrever(ctx, cortarNome(capi.nome), meio, 960, 48, 700)

  const largura = (LARGURA - 2 * MARGEM - VAO) / 2
  const altura = 280
  numerosDaImagem(r).forEach(({ valor, rotulo }, i) => {
    const x = MARGEM + (i % 2) * (largura + VAO)
    const y = 1020 + Math.floor(i / 2) * (altura + VAO)
    ctx.fillStyle = CLARO
    ctx.beginPath()
    ctx.roundRect(x, y, largura, altura, 48)
    ctx.fill()
    ctx.fillStyle = TEXTO
    escrever(ctx, valor, x + largura / 2, y + 160, 136, 800, largura - 64)
    escrever(ctx, rotulo, x + largura / 2, y + 226, 42, 600, largura - 48)
  })

  if (r.musculoTop)
    escrever(ctx, `Músculo do mês: ${NOMES_GRUPO[r.musculoTop.grupo]}`, meio, 1710, 52, 700)
  escrever(ctx, new URL(SITE).host, meio, 1820, 40, 600)

  return new Promise((ok, erro) =>
    canvas.toBlob((b) => (b ? ok(b) : erro(new Error('PNG vazio'))), 'image/png'),
  )
}

export async function compartilharResumo(r: ResumoMes, capi: CapiDoResumo) {
  const blob = await desenharResumo(r, capi)
  return compartilharImagem(
    `bora-${r.mes}.png`,
    new Uint8Array(await blob.arrayBuffer()),
    textoCompartilhar(r),
  )
}
