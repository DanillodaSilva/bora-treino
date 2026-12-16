import type { DataISO, DiaSemana, TipoSerie, Treino, TrocaDeDia } from '@/tipos'
import { diaSemana } from './datas'
import { SEGUNDOS_PADRAO } from './formatoSerie'
import { agruparConjuntos, DESCANSO_PADRAO } from './ordem'
import { unirTrocas } from './trocas'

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

export type TreinoDaAgenda = Pick<Treino, 'dias'> & Partial<Pick<Treino, 'id' | 'ordem'>>

export interface TreinoNoDia<T> {
  treino: T
  troca: TrocaDeDia | null
}

export function criarAgenda<T extends TreinoDaAgenda>(treinos: T[], trocas?: TrocaDeDia[]) {
  const vigentes = unirTrocas(trocas).filter((t) => t.para !== null && t.para !== t.de)
  const daFicha = (treino: T, data: DataISO) => treino.dias.includes(diaSemana(data))
  const ordenados = [...treinos].sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0))
  return (data: DataISO): TreinoNoDia<T>[] =>
    ordenados.flatMap((treino): TreinoNoDia<T>[] => {
      const suas = vigentes.filter((t) => t.treinoId === treino.id)
      if (daFicha(treino, data) && !suas.some((t) => t.de === data))
        return [{ treino, troca: null }]
      const troca = suas.find((t) => t.para === data && daFicha(treino, t.de))
      return troca ? [{ treino, troca }] : []
    })
}

export function agendaDaData<T extends TreinoDaAgenda>(
  treinos: T[],
  trocas: TrocaDeDia[] | undefined,
  data: DataISO,
): T[] {
  return criarAgenda(treinos, trocas)(data).map((x) => x.treino)
}

export function treinosQueSairam<T extends TreinoDaAgenda>(
  treinos: T[],
  trocas: TrocaDeDia[] | undefined,
  data: DataISO,
): { treino: T; para: DataISO }[] {
  return unirTrocas(trocas).flatMap(({ de, para, treinoId }) => {
    if (de !== data || para === null || para === de) return []
    const treino = treinos.find((t) => t.id === treinoId && t.dias.includes(diaSemana(de)))
    return treino ? [{ treino, para }] : []
  })
}

export function temTreinoNaData(treinos: TreinoDaAgenda[], trocas?: TrocaDeDia[]) {
  const agenda = criarAgenda(treinos, trocas)
  return (data: DataISO): boolean => agenda(data).length > 0
}

export function tituloDoTreino(nome: string, letra?: string): string {
  return letra && !/^treino\b/i.test(nome) ? `Treino ${letra} · ${nome}` : nome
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
