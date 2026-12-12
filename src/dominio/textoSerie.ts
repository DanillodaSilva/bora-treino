import type { ConfigUnidade, Queda, Serie, Unidade } from '@/tipos'
import { ajusteDaSerie, formatoDaSerie } from './formatoSerie'
import { fmtAjuste, fmtPlacas, fmtTempo, numeroCarga } from './formatos'
import { unidadeDaSerie, valorDaQueda } from './quedas'
import { fmtNaUnidade, rotuloUnidade, valorNaUnidade } from './unidades'

type SerieEscrita = Pick<
  Serie,
  'cargaKg' | 'placas' | 'reps' | 'corpoKg' | 'ajusteKg' | 'segundos' | 'quedas'
>

export interface PartesDaSerie {
  carga: string
  quantidade: string | null
  quedas: string[]
}

export function textoDaQueda(q: Queda, unidade: Unidade): string {
  const valor = valorDaQueda(q, unidade)
  const carga = valor === null ? '–' : unidade === 'corpo' ? fmtAjuste(valor) : numeroCarga(valor)
  return `${carga} × ${q.reps ?? '–'}`
}

export function partesDaSerie(serie: SerieEscrita, config: ConfigUnidade): PartesDaSerie {
  const unidade = unidadeDaSerie(serie, config)
  const valor = valorNaUnidade(serie, unidade)
  if (formatoDaSerie(serie) === 'tempo') {
    const tempo = fmtTempo(serie.segundos ?? 0)
    if (!valor) return { carga: tempo, quantidade: null, quedas: [] }
    return { carga: fmtNaUnidade(unidade)(valor), quantidade: tempo, quedas: [] }
  }
  return {
    carga: valor === null ? `– ${rotuloUnidade(unidade)}` : fmtNaUnidade(unidade)(valor),
    quantidade: String(serie.reps ?? '–'),
    quedas: (serie.quedas ?? []).map((q) => textoDaQueda(q, unidade)),
  }
}

const plural = (n: number, um: string, varios: string) =>
  `${numeroCarga(n)} ${n === 1 ? um : varios}`

function falaDoAjuste(ajuste: number): string {
  if (!ajuste) return 'peso do corpo'
  const kg = plural(Math.abs(ajuste), 'quilo', 'quilos')
  return `peso do corpo ${ajuste > 0 ? 'mais' : 'menos'} ${kg}`
}

export function falaDoTempo(segundos: number): string {
  const min = Math.floor(segundos / 60)
  const s = segundos % 60
  const partes = []
  if (min) partes.push(plural(min, 'minuto', 'minutos'))
  if (s || !min) partes.push(plural(s, 'segundo', 'segundos'))
  return partes.join(' e ')
}

export function falaDaSerie(serie: SerieEscrita, config: ConfigUnidade): string {
  const unidade = unidadeDaSerie(serie, config)
  const valor = valorNaUnidade(serie, unidade)
  if (formatoDaSerie(serie) === 'tempo') {
    const tempo = falaDoTempo(serie.segundos ?? 0)
    if (!valor) return tempo
    const carga = unidade === 'placa' ? fmtPlacas(valor) : plural(valor, 'quilo', 'quilos')
    return `${carga}, ${tempo}`
  }
  const { carga } = partesDaSerie(serie, config)
  const falada = unidade === 'corpo' ? falaDoAjuste(ajusteDaSerie(serie) ?? 0) : carga
  const reps = `${serie.reps ?? '–'} repetições`
  const n = serie.quedas?.length ?? 0
  return [falada, reps, ...(n ? [plural(n, 'queda', 'quedas')] : [])].join(', ')
}
