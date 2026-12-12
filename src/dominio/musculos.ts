import type { DataISO, Experiencia, Grupo, MetaSeries, Perfil, Serie, Sessao } from '@/tipos'
import { diferencaDias, inicioSemana, somarDias } from './datas'
import { GRUPOS } from './grupos'

export type GrupoMusculo = Exclude<Grupo, 'cardio' | 'outro'>
export type PeriodoMusculos = 'semana' | '7d' | '30d'
export type Situacao = 'abaixo' | 'na_meta' | 'acima'
export type CorMapa = 'nada' | 'pouco' | 'na_meta' | 'acima'

export type SerieMusculo = Pick<
  Serie,
  | 'sessaoId'
  | 'chave'
  | 'nomeExercicio'
  | 'grupo'
  | 'cargaKg'
  | 'placas'
  | 'reps'
  | 'feita'
  | 'segundos'
>
export type SessaoMusculo = Pick<Sessao, 'id' | 'data' | 'status'>

export const GRUPOS_MUSCULO = GRUPOS.filter(
  (g): g is GrupoMusculo => g !== 'cardio' && g !== 'outro',
)

export const META_PADRAO: Record<Experiencia, MetaSeries> = {
  iniciante: { min: 8, max: 12 },
  intermediario: { min: 10, max: 16 },
  avancado: { min: 12, max: 20 },
}

export const META_MIN = 1
export const META_MIN_MAX = 30
export const META_MAX = 40

export const DIAS_MEDIA = 30

export function metaDeSeries(perfil: Pick<Perfil, 'metaSeries' | 'experiencia'>): MetaSeries {
  return perfil.metaSeries ?? META_PADRAO[perfil.experiencia]
}

export function limitarMeta(meta: MetaSeries): MetaSeries {
  const min = Math.min(META_MIN_MAX, Math.max(META_MIN, Math.round(meta.min)))
  return { min, max: Math.min(META_MAX, Math.max(min, Math.round(meta.max))) }
}

export function serieConta(s: SerieMusculo): boolean {
  if (!s.feita) return false
  if (s.segundos !== null && s.segundos !== undefined) return s.segundos >= 1
  return (s.reps ?? 0) >= 1 || s.cargaKg !== null || (s.placas ?? null) !== null
}

export function seriesContadas<T extends SerieMusculo>(
  series: T[],
  sessoes: SessaoMusculo[],
  inicio?: DataISO,
  fim?: DataISO,
): (T & { data: DataISO })[] {
  const datas = new Map(
    sessoes
      .filter(
        (s) => s.status === 'concluida' && (!inicio || s.data >= inicio) && (!fim || s.data <= fim),
      )
      .map((s) => [s.id, s.data]),
  )
  return series.flatMap((s) => {
    const data = datas.get(s.sessaoId)
    return data && serieConta(s) ? [{ ...s, data }] : []
  })
}

export function seriesPorGrupo(
  series: SerieMusculo[],
  sessoes: SessaoMusculo[],
  inicio: DataISO,
  fim: DataISO,
): Record<Grupo, number> {
  const total = Object.fromEntries(GRUPOS.map((g) => [g, 0])) as Record<Grupo, number>
  for (const s of seriesContadas(series, sessoes, inicio, fim)) {
    if (s.grupo !== 'cardio' && s.grupo !== 'outro') total[s.grupo]++
  }
  return total
}

export function seriesOutros(
  series: SerieMusculo[],
  sessoes: SessaoMusculo[],
  inicio: DataISO,
  fim: DataISO,
): number {
  return seriesContadas(series, sessoes, inicio, fim).filter((s) => s.grupo === 'outro').length
}

export function intervaloDo(periodo: PeriodoMusculos, hoje: DataISO) {
  if (periodo === 'semana') {
    const inicio = inicioSemana(hoje)
    return { inicio, fim: somarDias(inicio, 6) }
  }
  return { inicio: somarDias(hoje, periodo === '7d' ? -6 : 1 - DIAS_MEDIA), fim: hoje }
}

export function mediaPorSemana(series: number, dias: number = DIAS_MEDIA): number {
  return Math.round((series / (dias / 7)) * 10) / 10
}

export function seriesDoPeriodo(
  series: SerieMusculo[],
  sessoes: SessaoMusculo[],
  periodo: PeriodoMusculos,
  hoje: DataISO,
): Record<Grupo, number> {
  const { inicio, fim } = intervaloDo(periodo, hoje)
  const total = seriesPorGrupo(series, sessoes, inicio, fim)
  if (periodo !== '30d') return total
  for (const g of GRUPOS_MUSCULO) total[g] = mediaPorSemana(total[g])
  return total
}

export function situacaoNaMeta(series: number, meta: MetaSeries): Situacao {
  if (series < meta.min) return 'abaixo'
  return series > meta.max ? 'acima' : 'na_meta'
}

export function corDoMapa(series: number, meta: MetaSeries): CorMapa {
  if (series <= 0) return 'nada'
  const situacao = situacaoNaMeta(series, meta)
  return situacao === 'abaixo' ? 'pouco' : situacao
}

export function linhasDaSemana(
  total: Record<Grupo, number>,
  gruposDaFicha: Grupo[],
): { grupo: GrupoMusculo; series: number }[] {
  return GRUPOS_MUSCULO.filter((g) => total[g] > 0 || gruposDaFicha.includes(g))
    .map((grupo) => ({ grupo, series: total[grupo] }))
    .sort((a, b) => b.series - a.series)
}

export interface DetalheMusculo {
  ultimaVez: DataISO | null
  exercicios: { chave: string; nome: string; series: number }[]
}

export function detalheDoMusculo(
  series: SerieMusculo[],
  sessoes: SessaoMusculo[],
  grupo: GrupoMusculo,
  inicio: DataISO,
  fim: DataISO,
): DetalheMusculo {
  const doGrupo = seriesContadas(
    series.filter((s) => s.grupo === grupo),
    sessoes,
  )
  let ultimaVez: DataISO | null = null
  const porChave = new Map<string, { chave: string; nome: string; series: number }>()
  for (const s of doGrupo) {
    if (!ultimaVez || s.data > ultimaVez) ultimaVez = s.data
    if (s.data < inicio || s.data > fim) continue
    const item = porChave.get(s.chave) ?? { chave: s.chave, nome: s.nomeExercicio, series: 0 }
    item.series++
    porChave.set(s.chave, item)
  }
  return {
    ultimaVez,
    exercicios: [...porChave.values()]
      .sort((a, b) => b.series - a.series || a.nome.localeCompare(b.nome, 'pt-BR'))
      .slice(0, 3),
  }
}

export function textoUltimaVez(data: DataISO | null, hoje: DataISO): string {
  if (!data) return 'Você ainda não treinou este músculo'
  const dias = diferencaDias(hoje, data)
  if (dias <= 0) return 'Última vez: hoje'
  return dias === 1 ? 'Última vez: ontem' : `Última vez: há ${dias} dias`
}
