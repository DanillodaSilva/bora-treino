import type { ConfigUnidade, Perfil, Serie, Unidade } from '@/tipos'
import { cargaDoCorpo } from './corpoNaSerie'
import { fmtAjuste, fmtCarga, fmtPlacas } from './formatos'
import { ajusteDaSerie, formatoDaSerie, type FormatoSerie } from './formatoSerie'
import { partesDaLinha } from './linhaDeCarga'
import type { PlanoBase } from './progressao'

export const KG: ConfigUnidade = { unidade: 'kg', kgPorPlaca: null }
export const CARGA_MAX = 500
export const PLACAS_MAX = 50
export const KG_POR_PLACA_MAX = 100

type ComCarga = Pick<Serie, 'cargaKg' | 'corpoKg' | 'ajusteKg' | 'segundos'> & {
  placas?: number | null
}

export type CargaGravada = Pick<Serie, 'cargaKg' | 'corpoKg' | 'ajusteKg'> & {
  placas: number | null
}

export function formatoDoRegistro(unidade: Unidade, tempo = false): FormatoSerie {
  if (tempo) return 'tempo'
  return unidade === 'corpo' ? 'corpo' : 'carga'
}

export function noFormato<T extends ComCarga>(series: T[], formato: FormatoSerie): T[] {
  return series.every((s) => formatoDaSerie(s) === formato)
    ? series
    : series.filter((s) => formatoDaSerie(s) === formato)
}

export function ultimaNoFormato<T extends ComCarga & { sessaoId: string; leve?: boolean }>(
  anteriores: T[],
  formato: FormatoSerie,
): T[] {
  const doFormato = noFormato(anteriores, formato).filter((s) => !s.leve)
  const ultima = doFormato[doFormato.length - 1]
  return ultima ? doFormato.filter((s) => s.sessaoId === ultima.sessaoId) : []
}

export function unidadeDaCarga(config: ConfigUnidade, tempo: boolean): ConfigUnidade {
  return tempo && config.unidade === 'corpo' ? KG : config
}

export function configDaChave(
  perfil: Pick<Perfil, 'unidades'> | null | undefined,
  linha: string,
): ConfigUnidade {
  const { chave, academiaId } = partesDaLinha(linha)
  const propria = perfil?.unidades?.[linha]
  const herdada = perfil?.unidades?.[chave] ?? KG
  if (propria || !academiaId) return propria ?? herdada
  return herdada.unidade === 'placa' ? { ...herdada, kgPorPlaca: null } : herdada
}

export function valorNaUnidade(serie: ComCarga, unidade: Unidade): number | null {
  if (unidade === 'corpo') return ajusteDaSerie(serie)
  return unidade === 'placa' ? (serie.placas ?? null) : serie.cargaKg
}

export function naUnidade<T extends ComCarga>(series: T[], unidade: Unidade): T[] {
  if (unidade === 'kg') return series
  if (unidade === 'corpo') {
    return series.map((s) => {
      const ajusteKg = ajusteDaSerie(s)
      return { ...s, cargaKg: ajusteKg, ajusteKg, corpoKg: null }
    })
  }
  return series.map((s) => ({ ...s, cargaKg: s.placas ?? null }))
}

export function limitarPlacas(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(PLACAS_MAX, Math.round(n))
}

export function kgDasPlacas(placas: number | null, kgPorPlaca: number | null): number | null {
  if (placas === null || kgPorPlaca === null) return null
  return Math.round(placas * kgPorPlaca * 100) / 100
}

export function cargaDaSerie(
  valor: number | null,
  config: ConfigUnidade,
  pesoKg: number | null = null,
): CargaGravada {
  if (config.unidade === 'kg') return { cargaKg: valor, placas: null }
  if (config.unidade === 'corpo') {
    return { ...cargaDoCorpo(pesoKg, config.pctCorpo, valor), placas: null }
  }
  const placas = valor === null ? null : limitarPlacas(valor)
  return { placas, cargaKg: kgDasPlacas(placas, config.kgPorPlaca) }
}

export function converterSerie(
  serie: ComCarga,
  config: ConfigUnidade,
  pesoKg: number | null = null,
  cargaEraLastro = false,
): CargaGravada {
  const ajuste = ajusteDaSerie(serie)
  if (config.unidade === 'corpo') {
    return cargaDaSerie(ajuste ?? (cargaEraLastro ? serie.cargaKg : 0), config, pesoKg)
  }
  const semCorpo = ajuste === null ? {} : { corpoKg: null, ajusteKg: null }
  const emKg = ajuste === null ? serie.cargaKg : ajuste > 0 ? ajuste : null
  if (config.unidade === 'kg') return { cargaKg: emKg, placas: null, ...semCorpo }
  const temPlacas = serie.placas !== null && serie.placas !== undefined
  const placas = temPlacas
    ? (serie.placas ?? null)
    : emKg !== null && config.kgPorPlaca
      ? limitarPlacas(emKg / config.kgPorPlaca)
      : null
  return { placas, cargaKg: kgDasPlacas(placas, config.kgPorPlaca), ...semCorpo }
}

export function cargaDeReserva(historico: ComCarga[], config: ConfigUnidade): number | null {
  const formato = formatoDoRegistro(config.unidade)
  for (let i = historico.length - 1; i >= 0; i--) {
    const s = historico[i]
    if (formatoDaSerie(s) !== formato) continue
    if (formato === 'corpo') return ajusteDaSerie(s)
    const valor = config.unidade === 'kg' ? s.cargaKg : converterSerie(s, config).placas
    if (valor !== null && valor > 0) return valor
  }
  return null
}

export function fmtNaUnidade(unidade: Unidade): (valor: number) => string {
  if (unidade === 'corpo') return fmtAjuste
  return unidade === 'placa' ? fmtPlacas : fmtCarga
}

export function planoNaUnidade<T extends PlanoBase>(plano: T, unidade: Unidade): T {
  if (unidade !== 'placa') return plano
  return { ...plano, cargaInicialKg: null, incrementoKg: 1 }
}

export function rotuloUnidade(unidade: Unidade): string {
  return unidade === 'placa' ? 'placas' : 'kg'
}
