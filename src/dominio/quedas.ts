import type { ConfigUnidade, Queda, Serie, Unidade } from '@/tipos'
import { cargaEfetiva, limitarAjuste } from './corpoNaSerie'
import { ajusteDaSerie, formatoDaSerie } from './formatoSerie'
import { cargaDaSerie, valorNaUnidade } from './unidades'

export const MAX_QUEDAS = 3
const FRACAO = 0.8
const AJUDA_A_MAIS = 10

type SerieComQuedas = Pick<
  Serie,
  'cargaKg' | 'placas' | 'reps' | 'corpoKg' | 'ajusteKg' | 'segundos' | 'quedas'
>

export function unidadeDaSerie(serie: SerieComQuedas, config: ConfigUnidade): Unidade {
  if (formatoDaSerie(serie) === 'corpo') return 'corpo'
  return config.unidade === 'corpo' ? 'kg' : config.unidade
}

export function valorDaQueda(q: Queda, unidade: Unidade): number | null {
  if (unidade === 'corpo') return q.ajusteKg ?? 0
  return unidade === 'placa' ? (q.placas ?? null) : q.cargaKg
}

export function quedaCom(
  serie: SerieComQuedas,
  config: ConfigUnidade,
  valor: number | null,
  reps: number | null,
): Queda {
  const unidade = unidadeDaSerie(serie, config)
  if (unidade === 'corpo') {
    const ajusteKg = limitarAjuste(valor ?? 0)
    return { cargaKg: cargaEfetiva(serie.corpoKg ?? null, ajusteKg), ajusteKg, reps }
  }
  const { cargaKg, placas } = cargaDaSerie(valor, { ...config, unidade })
  return unidade === 'placa' ? { cargaKg, placas, reps } : { cargaKg, reps }
}

function valorMenor(anterior: number | null, unidade: Unidade, passoKg: number): number | null {
  if (unidade === 'corpo') return (anterior ?? 0) > 0 ? 0 : (anterior ?? 0) - AJUDA_A_MAIS
  if (anterior === null) return null
  if (unidade === 'placa') return Math.max(1, Math.round(anterior * FRACAO))
  return (
    Math.round((Math.round((anterior * FRACAO) / passoKg) * passoKg + Number.EPSILON) * 100) / 100
  )
}

export function novaQueda(
  serie: SerieComQuedas,
  config: ConfigUnidade,
  passoKg: number,
  daUltimaVez?: Queda,
): Queda {
  if (daUltimaVez) {
    const unidade = unidadeDaSerie(serie, config)
    return quedaCom(serie, config, valorDaQueda(daUltimaVez, unidade), daUltimaVez.reps)
  }
  const unidade = unidadeDaSerie(serie, config)
  const quedas = serie.quedas ?? []
  const ultima = quedas[quedas.length - 1]
  const anterior = ultima
    ? valorDaQueda(ultima, unidade)
    : unidade === 'corpo'
      ? ajusteDaSerie(serie)
      : valorNaUnidade(serie, unidade)
  return quedaCom(serie, config, valorMenor(anterior, unidade, passoKg), serie.reps)
}
