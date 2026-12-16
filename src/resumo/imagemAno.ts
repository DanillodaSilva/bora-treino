import { fmtInteiro, numeroPeso } from '@/dominio/formatos'
import type { Retrospectiva } from '@/dominio/retrospectiva'
import { compartilharImagem } from '@/nativo/arquivos'
import {
  ALTURA_BLOCO,
  escrever,
  escreverRodape,
  LARGURA,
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

export type ParteDoAno = 'dias' | 'horas' | 'toneladas' | 'evolucao'
export type PartesDoAno = Record<ParteDoAno, boolean>

const ORDEM: ParteDoAno[] = ['dias', 'horas', 'toneladas', 'evolucao']
const TOPO = 280
const FIM = 1750
const ANTES_DOS_BLOCOS = 64

export function blocoDoAno(r: Retrospectiva, parte: ParteDoAno): BlocoDaImagem | null {
  if (parte === 'evolucao')
    return r.evolucao && { valor: `+${r.evolucao.pct}%`, rotulo: r.evolucao.nome }
  const n = r[parte]
  if (n <= 0) return null
  const nomes = {
    dias: ['dia treinado', 'dias treinados'],
    horas: ['hora de treino', 'horas de treino'],
    toneladas: ['tonelada', 'toneladas'],
  }[parte]
  const decimal = parte === 'toneladas' && n < 100
  return { valor: decimal ? numeroPeso(n) : fmtInteiro(n), rotulo: nomes[n === 1 ? 0 : 1] }
}

export function blocosDoAno(r: Retrospectiva, partes: PartesDoAno): BlocoDaImagem[] {
  return ORDEM.flatMap((p) => (partes[p] ? (blocoDoAno(r, p) ?? []) : []))
}

export async function desenharAno(
  r: Retrospectiva,
  partes: PartesDoAno,
  capi: CapiDaImagem,
): Promise<Blob> {
  const desenharCapi = await prepararCapi(capi, 'orgulhosa')
  const { canvas, ctx } = novaImagem()
  escrever(ctx, `Meu ${r.ano} no Bora`, LARGURA / 2, 190, 84, 800)

  const blocos = blocosDoAno(r, partes)
  const linhas = Math.ceil(blocos.length / 2)
  const altura = 2 * RAIO_CAPI + (linhas ? ANTES_DOS_BLOCOS + linhas * (ALTURA_BLOCO + VAO) : 0)
  const topo = TOPO + Math.max(0, (FIM - TOPO - altura) / 2)
  await desenharCapi(ctx, topo)

  ctx.fillStyle = TEXTO
  desenharBlocos(ctx, blocos, topo + 2 * RAIO_CAPI + ANTES_DOS_BLOCOS)
  escreverRodape(ctx)
  return paraPng(canvas)
}

export async function compartilharAno(blob: Blob, r: Retrospectiva, partes: PartesDoAno) {
  const citados = blocosDoAno(r, { ...partes, evolucao: false }).map(
    (b) => `${b.valor} ${b.rotulo}`,
  )
  const texto = citados.length
    ? `Meu ${r.ano} no Bora: ${new Intl.ListFormat('pt-BR').format(citados)}.`
    : `Meu ${r.ano} no Bora.`
  return compartilharImagem(
    `bora-${r.ano}.png`,
    new Uint8Array(await blob.arrayBuffer()),
    texto,
    'Compartilhar retrospectiva',
  )
}
