import type { ConfigUnidade, TipoSerie } from '@/tipos'
import { alvoDeTempo, limitarSegundos, type ValoresSerie } from './formatoSerie'
import { preencher, type PlanoBase } from './progressao'
import {
  cargaDaSerie,
  formatoDoRegistro,
  naUnidade,
  noFormato,
  planoNaUnidade,
  unidadeDaCarga,
  type CargaGravada,
} from './unidades'

export type PlanoComTempo = PlanoBase & {
  tipo?: TipoSerie
  segMin?: number | null
  segMax?: number | null
}

export type ValoresNovos = CargaGravada & { reps: number | null; segundos?: number }

export const SEM_FORMATO = {
  corpoKg: undefined,
  ajusteKg: undefined,
  segundos: undefined,
  quedas: undefined,
}

export function valoresDasSeries(
  plano: PlanoComTempo,
  ultimas: (ValoresSerie & { ordem: number })[],
  config: ConfigUnidade,
  {
    quantidade = plano.series,
    reserva = null,
    pesoKg = null,
  }: { quantidade?: number; reserva?: number | null; pesoKg?: number | null } = {},
): ValoresNovos[] {
  const tempo = plano.tipo === 'tempo'
  const carga = unidadeDaCarga(config, tempo)
  const formato = formatoDoRegistro(carga.unidade, tempo)
  const anteriores = naUnidade(noFormato(ultimas, formato), carga.unidade)
  const naCarga = planoNaUnidade(plano, carga.unidade)
  if (formato === 'carga') {
    return preencher(naCarga, anteriores, quantidade, reserva).map((b) => ({
      ...cargaDaSerie(b.cargaKg, carga),
      reps: b.reps,
    }))
  }
  const ordenadas = [...anteriores].sort((a, b) => a.ordem - b.ordem)
  return Array.from({ length: quantidade }, (_, i) => {
    const anterior = ordenadas[i] ?? ordenadas[ordenadas.length - 1]
    if (formato === 'tempo') {
      return {
        ...cargaDaSerie(anterior ? anterior.cargaKg : naCarga.cargaInicialKg, carga),
        reps: null,
        segundos: limitarSegundos(anterior?.segundos ?? alvoDeTempo(plano)),
      }
    }
    const ajuste = anterior ? anterior.cargaKg : (reserva ?? naCarga.cargaInicialKg)
    return {
      ...cargaDaSerie(ajuste ?? 0, carga, pesoKg),
      reps: anterior ? anterior.reps : plano.repsMax,
    }
  })
}
