import { capiEmPng, cenarioEmPng } from '@/app/capiPng'
import { dataPorExtenso } from '@/dominio/datas'
import { fmtInteiro, numeroCarga } from '@/dominio/formatos'
import { compartilharImagem } from '@/nativo/arquivos'
import type { DataISO, ItensEquipados } from '@/tipos'
import {
  ALTURA_BLOCO,
  carregarFonte,
  carregarImagem,
  CLARO,
  desenharBloco,
  escrever,
  escreverRodape,
  LARGURA,
  MARGEM,
  novaImagem,
  paraPng,
  TEXTO,
  VAO,
} from './base'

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

export interface CapiDoTreino {
  estagio: number
  nome: string
  itens: ItensEquipados
}

interface Bloco {
  valor: string
  rotulo: string
}

const MAX_RECORDES = 3
const RAIO = 310
const LADO_CAPI = 520
const PE_NO_CHAO = 32
const TOPO = 280
const FIM = 1750
const LINHA_RECORDE = 60

export function tituloDoTreino(nome: string, letra?: string): string {
  return letra && !/^treino\b/i.test(nome) ? `Treino ${letra} · ${nome}` : nome
}

export function blocoDaParte(treino: TreinoDaImagem, parte: ParteDaImagem): Bloco | null {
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

export function blocosDaImagem(treino: TreinoDaImagem, partes: PartesDaImagem): Bloco[] {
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
  const { cenario, ...roupas } = capi.itens
  const [png, fundo] = await Promise.all([
    capiEmPng(
      {
        estagio: capi.estagio,
        humor: treino.recordes.length ? 'recorde' : 'orgulhosa',
        nome: capi.nome,
        itens: roupas,
      },
      LADO_CAPI,
    ),
    cenario ? cenarioEmPng(cenario, RAIO * 2) : '',
    carregarFonte(),
  ])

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
  const total = 2 * RAIO + 24 + alturaBlocos + alturaRecordes
  const topo = TOPO + Math.max(0, (FIM - TOPO - total) / 2)
  const centro = topo + RAIO

  ctx.save()
  ctx.beginPath()
  ctx.arc(meio, centro, RAIO, 0, Math.PI * 2)
  ctx.fillStyle = CLARO
  ctx.fill()
  ctx.clip()
  if (fundo) ctx.drawImage(await carregarImagem(fundo), meio - RAIO, topo, 2 * RAIO, 2 * RAIO)
  ctx.restore()
  if (png) {
    ctx.drawImage(
      await carregarImagem(png),
      meio - LADO_CAPI / 2,
      centro - LADO_CAPI / 2 + (fundo ? PE_NO_CHAO : 0),
      LADO_CAPI,
      LADO_CAPI,
    )
  }

  ctx.fillStyle = TEXTO
  let y = topo + 2 * RAIO + 24 + (linhas ? 24 : 0)
  if (!blocos.length) escrever(ctx, 'Treino feito', meio, y + 100, 96, 800)
  blocos.forEach((bloco, i) => {
    const sozinho = i === blocos.length - 1 && i % 2 === 0
    const largura = sozinho ? util : (util - VAO) / 2
    const x = MARGEM + (i % 2) * (largura + VAO)
    desenharBloco(ctx, bloco, x, y + Math.floor(i / 2) * (ALTURA_BLOCO + VAO), largura)
  })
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
