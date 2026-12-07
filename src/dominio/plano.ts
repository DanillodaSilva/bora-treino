import type { DiaSemana, Treino } from '@/tipos'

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

export function duracaoEstimadaMin(
  exercicios: { series: number; descansoSeg: number | null }[],
): number {
  let segundos = 0
  for (const e of exercicios) {
    segundos += e.series * 45 + Math.max(0, e.series - 1) * (e.descansoSeg ?? 90) + 60
  }
  return Math.round(segundos / 60 / 5) * 5
}
