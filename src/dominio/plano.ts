import type { DiaSemana, TipoSerie, Treino } from '@/tipos'
import { SEGUNDOS_PADRAO } from './formatoSerie'
import { agruparConjuntos, DESCANSO_PADRAO } from './ordem'

export function treinosDoDia<T extends Pick<Treino, 'dias' | 'ordem'>>(
  treinos: T[],
  dia: DiaSemana,
): T[] {
  return treinos.filter((t) => t.dias.includes(dia)).sort((a, b) => a.ordem - b.ordem)
}

export function treinoDoDia<T extends Pick<Treino, 'dias' | 'ordem'>>(
  treinos: T[],
  dia: DiaSemana,
): T | null {
  return treinosDoDia(treinos, dia)[0] ?? null
}

export function diasPlanejados(treinos: Pick<Treino, 'dias'>[]): Set<DiaSemana> {
  return new Set(treinos.flatMap((t) => t.dias))
}

export interface ExercicioDuracao {
  series: number
  descansoSeg: number | null
  tipo?: TipoSerie
  segMax?: number | null
  conjunto?: string | null
}

const SEGUNDOS_POR_SERIE = 45
const SEGUNDOS_DE_PREPARO = 10
const SEGUNDOS_DE_TROCA = 60

function segundosDaSerie(e: ExercicioDuracao): number {
  if (e.tipo !== 'tempo') return SEGUNDOS_POR_SERIE
  return (e.segMax ?? SEGUNDOS_PADRAO) + SEGUNDOS_DE_PREPARO
}

export function duracaoEstimadaSeg(exercicios: ExercicioDuracao[]): number {
  let segundos = 0
  for (const membros of agruparConjuntos(exercicios)) {
    const rodadas = Math.max(...membros.map((e) => e.series))
    const descanso = Math.max(...membros.map((e) => e.descansoSeg ?? DESCANSO_PADRAO))
    for (const e of membros) segundos += e.series * segundosDaSerie(e) + SEGUNDOS_DE_TROCA
    segundos += Math.max(0, rodadas - 1) * descanso
  }
  return segundos
}

export function duracaoEstimadaMin(exercicios: ExercicioDuracao[]): number {
  return Math.round(duracaoEstimadaSeg(exercicios) / 60 / 5) * 5
}
