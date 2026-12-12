import type { ConfigUnidade, DataISO, ExercicioPlano } from '@/tipos'
import { cargaLeve, recomecoVigente, seriesLeves } from './estagnacao'
import type { ValoresSerie } from './formatoSerie'
import { cargaDaSerie, formatoDoRegistro, valorNaUnidade } from './unidades'
import { valoresDasSeries, type PlanoComTempo, type ValoresNovos } from './valoresSerie'

export interface ContextoSeries {
  ultimas: (ValoresSerie & { ordem: number })[]
  ultimaData: DataISO | null
  config: ConfigUnidade
  reserva?: number | null
  pesoKg?: number | null
  semanaLeve?: boolean
  quantidade?: number
}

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
  const valores = valoresDasSeries(plano, recomeco === null ? c.ultimas : [], c.config, {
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
