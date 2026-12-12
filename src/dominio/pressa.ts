import type { Grupo, MetaSeries, MinutosPressa } from '@/tipos'
import { noCatalogo } from './equivalentes'
import { agruparConjuntos } from './ordem'
import { duracaoEstimadaSeg, type ExercicioDuracao } from './plano'

export const OPCOES_PRESSA: MinutosPressa[] = [20, 30, 45]
export const MINIMO_DE_SERIES = 2
const PONTOS_COMPOSTO = 100
const PONTOS_MUSCULO_MAX = 50

export interface ExercicioPressa extends ExercicioDuracao {
  nome: string
  grupo: Grupo
}

export interface TreinoEncurtado {
  series: number[]
  segundos: number
  cabe: boolean
}

export function jaCabe(exercicios: ExercicioDuracao[], minutos: MinutosPressa): boolean {
  return duracaoEstimadaSeg(exercicios) <= minutos * 60
}

interface Peca {
  indices: number[]
  pontos: number
}

function ehComposto(nome: string): boolean {
  const padrao = noCatalogo(nome)?.padrao
  return !!padrao && /^(empurrar_|puxar_|agachar$|dobrar_quadril$)/.test(padrao)
}

export function pontosNaPressa(
  e: Pick<ExercicioPressa, 'nome' | 'grupo'>,
  posicao: number,
  seriesDaSemana: Partial<Record<Grupo, number>>,
  meta: Pick<MetaSeries, 'min'>,
): number {
  const semMeta = e.grupo === 'outro' || e.grupo === 'cardio'
  const faltam = semMeta ? 0 : Math.max(0, meta.min - (seriesDaSemana[e.grupo] ?? 0))
  return (
    (ehComposto(e.nome) ? PONTOS_COMPOSTO : 0) + Math.min(PONTOS_MUSCULO_MAX, 5 * faltam) - posicao
  )
}

export function encurtarTreino(
  exercicios: ExercicioPressa[],
  minutos: number,
  seriesDaSemana: Partial<Record<Grupo, number>>,
  meta: Pick<MetaSeries, 'min'>,
): TreinoEncurtado {
  const limite = minutos * 60
  const series = exercicios.map((e) => e.series)
  const duracao = () =>
    duracaoEstimadaSeg(
      exercicios.map((e, i) => ({ ...e, series: series[i] })).filter((e) => e.series > 0),
    )
  const resultado = () => {
    const segundos = duracao()
    return { series, segundos, cabe: segundos <= limite }
  }
  if (duracao() <= limite) return resultado()

  let posicao = 0
  const pecas: Peca[] = agruparConjuntos(exercicios).map((membros) => {
    const indices = membros.map(() => posicao++)
    const pontos = Math.max(
      ...indices.map((i) => pontosNaPressa(exercicios[i], i, seriesDaSemana, meta)),
    )
    return { indices, pontos }
  })
  const crescente = [...pecas].sort((a, b) => a.pontos - b.pontos)
  const decrescente = [...crescente].reverse()
  const rodadas = (p: Peca) => Math.max(...p.indices.map((i) => series[i]))
  const deixarCom = (p: Peca, total: number) => {
    for (const i of p.indices) series[i] = Math.min(exercicios[i].series, total)
  }

  let mudou = true
  while (mudou && duracao() > limite) {
    mudou = false
    for (const p of crescente) {
      if (duracao() <= limite) break
      const atual = rodadas(p)
      if (atual <= MINIMO_DE_SERIES) continue
      deixarCom(p, atual - 1)
      mudou = true
    }
  }

  const minimoDeExercicios = Math.min(2, exercicios.length)
  for (const p of crescente) {
    if (duracao() <= limite) break
    const restam = series.filter((n) => n > 0).length - p.indices.length
    if (restam >= minimoDeExercicios) deixarCom(p, 0)
  }

  let devolveu = duracao() <= limite
  while (devolveu) {
    devolveu = false
    for (const p of decrescente) {
      const atual = rodadas(p)
      if (!atual || p.indices.every((i) => series[i] >= exercicios[i].series)) continue
      deixarCom(p, atual + 1)
      if (duracao() <= limite) {
        devolveu = true
        break
      }
      deixarCom(p, atual)
    }
  }
  return resultado()
}
