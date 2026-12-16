import type { ConfigUnidade, DataISO, ExercicioPlano, Unidade } from '@/tipos'
import { cargaLeve, recomecoVigente, seriesLeves } from './estagnacao'
import { ajusteDaSerie, type ValoresSerie } from './formatoSerie'
import { melhorSerie, textoDaMelhor } from './progressao'
import {
  cargaDaSerie,
  fmtNaUnidade,
  formatoDoRegistro,
  naUnidade,
  valorNaUnidade,
} from './unidades'
import { valoresDasSeries, type PlanoComTempo, type ValoresNovos } from './valoresSerie'

export interface ContextoSeries {
  ultimas: (ValoresSerie & { ordem: number })[]
  ultimaData: DataISO | null
  config: ConfigUnidade
  reserva?: number | null
  pesoKg?: number | null
  semanaLeve?: boolean
  quantidade?: number
  outra?: Pick<OutraAcademia, 'ultimas'> | null
}

export interface OutraAcademia {
  nome: string
  unidade: Unidade
  ultimas: (ValoresSerie & { ordem: number; feita: boolean })[]
}

export function textoPrimeiraVez({ nome, unidade, ultimas }: OutraAcademia): string {
  const melhor = melhorSerie(naUnidade(ultimas, unidade))
  const la = melhor
    ? ` Na ${nome}: ${textoDaMelhor(melhor, fmtNaUnidade(unidade)).replaceAll(' ', '\u00a0')}.`
    : ''
  return `Primeira vez nesta academia.${la}`
}

const semPeso = <T extends ValoresSerie>(s: T): T => ({
  ...s,
  cargaKg: null,
  placas: null,
  ...(ajusteDaSerie(s) !== null && { ajusteKg: 0 }),
})

export type SeriePreparada = ValoresNovos & { leve?: true }

export function seriesDoPlano(plano: Pick<ExercicioPlano, 'series'>, semanaLeve: boolean): number {
  return semanaLeve ? seriesLeves(plano.series) : plano.series
}

export function prepararSeries(
  plano: PlanoComTempo & Pick<ExercicioPlano, 'recomecarCom'>,
  c: ContextoSeries,
): SeriePreparada[] {
  const emCarga = formatoDoRegistro(c.config.unidade, plano.tipo === 'tempo') === 'carga'
  const leve = emCarga && !!c.semanaLeve
  const recomeco = emCarga ? recomecoVigente(plano, c.ultimaData) : null
  const base = c.outra ? { ...plano, cargaInicialKg: null } : plano
  const ultimas = c.outra ? c.outra.ultimas.map(semPeso) : recomeco === null ? c.ultimas : []
  const valores = valoresDasSeries(base, ultimas, c.config, {
    quantidade: c.quantidade ?? seriesDoPlano(plano, leve),
    reserva: recomeco ?? c.reserva,
    pesoKg: c.pesoKg,
  })
  if (!leve) return valores
  const { unidade } = c.config
  return valores.map((v) => ({
    ...v,
    ...cargaDaSerie(cargaLeve(valorNaUnidade(v, unidade), unidade, plano.incrementoKg), c.config),
    leve: true,
  }))
}
