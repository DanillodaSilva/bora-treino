import { dataPorExtenso } from '@/dominio/datas'
import { fmtInteiro, numeroCarga } from '@/dominio/formatos'
import { compartilharImagem } from '@/nativo/arquivos'
import type { DataISO } from '@/tipos'
import {
  ALTURA_BLOCO,
  escrever,
  escreverRodape,
  LARGURA,
  MARGEM,
  novaImagem,
  paraPng,
  TEXTO,
  VAO,
} from './base'
import {
  desenharBlocos,
  prepararCapi,
  RAIO_CAPI,
  type BlocoDaImagem,
  type CapiDaImagem,
} from './pecasDaImagem'

export interface TreinoDaImagem {
  data: DataISO
  titulo: string
  minutos: number
  series: number
  volumeKg: number
  recordes: { nome: string; texto: string }[]
}

export type ParteDaImagem = 'duracao' | 'series' | 'volume' | 'recordes'
export type PartesDaImagem = Record<ParteDaImagem, boolean>

export type CapiDoTreino = CapiDaImagem

const MAX_RECORDES = 3
const TOPO = 280
const FIM = 1750
const LINHA_RECORDE = 60

export function blocoDaParte(treino: TreinoDaImagem, parte: ParteDaImagem): BlocoDaImagem | null {
  const contar = (n: number, um: string, varios: string) =>
    n > 0 ? { valor: fmtInteiro(n), rotulo: n === 1 ? um : varios } : null
  if (parte === 'duracao') return contar(treino.minutos, 'min', 'min')
  if (parte === 'series') return contar(treino.series, 'série', 'séries')
  if (parte === 'recordes') return contar(treino.recordes.length, 'recorde', 'recordes')
  const kg = Math.round(treino.volumeKg)
  if (kg < 1000) return contar(kg, 'kg', 'kg')
  const toneladas = Math.round(kg / 100) / 10
  return { valor: numeroCarga(toneladas), rotulo: toneladas === 1 ? 'tonelada' : 'toneladas' }
}

export function blocosDaImagem(treino: TreinoDaImagem, partes: PartesDaImagem): BlocoDaImagem[] {
  const ordem: ParteDaImagem[] = ['duracao', 'series', 'volume', 'recordes']
  return ordem.flatMap((p) => (partes[p] ? (blocoDaParte(treino, p) ?? []) : []))
}

export function textoDoTreino(treino: TreinoDaImagem, partes: PartesDaImagem): string {
  const citar = (lista: ParteDaImagem[]) =>
    blocosDaImagem(treino, {
      duracao: partes.duracao && lista.includes('duracao'),
      series: partes.series && lista.includes('series'),
      volume: partes.volume && lista.includes('volume'),
      recordes: false,
    }).map((b) => `${b.valor} ${b.rotulo}`)
  const principais = citar(['series', 'volume'])
  const citados = principais.length ? principais : citar(['duracao'])
  return citados.length ? `Treino feito no Bora: ${citados.join(' e ')}.` : 'Treino feito no Bora.'
}

export async function desenharTreino(
  treino: TreinoDaImagem,
  partes: PartesDaImagem,
  capi: CapiDoTreino,
): Promise<Blob> {
  const desenharCapi = await prepararCapi(capi, treino.recordes.length ? 'recorde' : 'orgulhosa')
  const { canvas, ctx } = novaImagem()
  const meio = LARGURA / 2
  const util = LARGURA - 2 * MARGEM
  const dia = dataPorExtenso(treino.data)
  escrever(ctx, treino.titulo, meio, 170, 72, 800, util, 44)
  escrever(ctx, dia.charAt(0).toLowerCase() + dia.slice(1), meio, 236, 44, 600)

  const blocos = blocosDaImagem(treino, partes)
  const recordes = partes.recordes ? treino.recordes.slice(0, MAX_RECORDES) : []
  const linhas = Math.ceil(blocos.length / 2)
  const alturaBlocos = linhas ? linhas * (ALTURA_BLOCO + VAO) : 140
  const alturaRecordes = recordes.length ? 30 + recordes.length * LINHA_RECORDE : 0
  const total = 2 * RAIO_CAPI + 24 + alturaBlocos + alturaRecordes
  const topo = TOPO + Math.max(0, (FIM - TOPO - total) / 2)
  await desenharCapi(ctx, topo)

  ctx.fillStyle = TEXTO
  let y = topo + 2 * RAIO_CAPI + 24 + (linhas ? 24 : 0)
  if (!blocos.length) escrever(ctx, 'Treino feito', meio, y + 100, 96, 800)
  desenharBlocos(ctx, blocos, y)
  y += alturaBlocos + 48
  recordes.forEach((r, i) =>
    escrever(ctx, `${r.nome} · ${r.texto}`, meio, y + i * LINHA_RECORDE, 42, 700, util, 34),
  )
  escreverRodape(ctx)
  return paraPng(canvas)
}

export async function compartilharTreino(
  blob: Blob,
  treino: TreinoDaImagem,
  partes: PartesDaImagem,
) {
  return compartilharImagem(
    `bora-treino-${treino.data}.png`,
    new Uint8Array(await blob.arrayBuffer()),
    textoDoTreino(treino, partes),
    'Compartilhar treino',
  )
}
