import type { DataISO, Sessao } from '@/tipos'
import { diferencaDias, inicioSemana } from './datas'

export const MOEDAS = { treino: 10, porDiaSeguido: 2, sequenciaMax: 10, meta: 50 }
export const OPCOES_CARDIO = [10, 20, 30, 45, 60] as const

const FAIXAS_CARDIO: [number, number][] = [
  [30, 15],
  [20, 10],
  [10, 5],
]

export type SessaoMoedas = Pick<Sessao, 'id' | 'data' | 'status'> & { cardioMin?: number | null }

export interface GanhoMoedas {
  data: DataISO
  diasSeguidos: number
  treino: number
  sequencia: number
  meta: number
  cardio: number
  missoes: number
  total: number
}

export type MoedasMissao = { data: DataISO; moedas: number }

export function moedasCardio(minutos: number | null | undefined): number {
  if (!minutos) return 0
  return FAIXAS_CARDIO.find(([min]) => minutos >= min)?.[1] ?? 0
}

export function bonusSequencia(diasSeguidos: number): number {
  if (diasSeguidos < 2) return 0
  return Math.min(MOEDAS.sequenciaMax, MOEDAS.porDiaSeguido * (diasSeguidos - 1))
}

export function moedasPorDia(
  sessoes: SessaoMoedas[],
  diasPorSemana: number,
  missoes: readonly MoedasMissao[] = [],
): GanhoMoedas[] {
  const base = moedasDasSessoes(sessoes, diasPorSemana)
  if (!missoes.length) return base
  const porDia = new Map(base.map((g) => [g.data, g]))
  for (const m of missoes) {
    const g = porDia.get(m.data) ?? {
      data: m.data,
      diasSeguidos: 0,
      treino: 0,
      sequencia: 0,
      meta: 0,
      cardio: 0,
      missoes: 0,
      total: 0,
    }
    porDia.set(m.data, { ...g, missoes: g.missoes + m.moedas, total: g.total + m.moedas })
  }
  return [...porDia.values()].sort((a, b) => a.data.localeCompare(b.data))
}

function moedasDasSessoes(sessoes: SessaoMoedas[], diasPorSemana: number): GanhoMoedas[] {
  const porDia = new Map<DataISO, SessaoMoedas[]>()
  for (const s of sessoes) {
    if (s.status !== 'concluida') continue
    const lista = porDia.get(s.data)
    if (lista) lista.push(s)
    else porDia.set(s.data, [s])
  }
  const dias = [...porDia.keys()].sort()
  const contagemSemana = new Map<DataISO, number>()
  let anterior: DataISO | null = null
  let seguidos = 0
  return dias.map((data) => {
    seguidos = anterior !== null && diferencaDias(data, anterior) === 1 ? seguidos + 1 : 1
    anterior = data
    const semana = inicioSemana(data)
    const n = (contagemSemana.get(semana) ?? 0) + 1
    contagemSemana.set(semana, n)
    const ganho = {
      data,
      diasSeguidos: seguidos,
      treino: MOEDAS.treino,
      sequencia: bonusSequencia(seguidos),
      meta: n === diasPorSemana ? MOEDAS.meta : 0,
      cardio: Math.max(...porDia.get(data)!.map((s) => moedasCardio(s.cardioMin))),
      missoes: 0,
    }
    return { ...ganho, total: ganho.treino + ganho.sequencia + ganho.meta + ganho.cardio }
  })
}

export function moedasGanhas(
  sessoes: SessaoMoedas[],
  diasPorSemana: number,
  missoes: readonly MoedasMissao[] = [],
): number {
  return moedasPorDia(sessoes, diasPorSemana, missoes).reduce((s, g) => s + g.total, 0)
}

export function moedasDaSessao(
  sessoes: SessaoMoedas[],
  diasPorSemana: number,
  sessaoId: string,
): { ganho: number; detalhe: GanhoMoedas | null } {
  const depois = moedasPorDia(sessoes, diasPorSemana)
  const antes = moedasPorDia(
    sessoes.filter((s) => s.id !== sessaoId),
    diasPorSemana,
  )
  const soma = (lista: GanhoMoedas[]) => lista.reduce((s, g) => s + g.total, 0)
  const data = sessoes.find((s) => s.id === sessaoId)?.data
  const dia = depois.find((g) => g.data === data)
  const diaAntes = antes.find((g) => g.data === data)
  const detalhe = dia
    ? {
        ...dia,
        treino: dia.treino - (diaAntes?.treino ?? 0),
        sequencia: dia.sequencia - (diaAntes?.sequencia ?? 0),
        meta: dia.meta - (diaAntes?.meta ?? 0),
        cardio: dia.cardio - (diaAntes?.cardio ?? 0),
        missoes: 0,
        total: dia.total - (diaAntes?.total ?? 0),
      }
    : null
  return { ganho: soma(depois) - soma(antes), detalhe }
}

export function saldoMoedas(ganhas: number, gastas: number): number {
  return ganhas - gastas
}
