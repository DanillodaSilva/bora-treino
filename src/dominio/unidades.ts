import type { ConfigUnidade, Perfil, Serie, Unidade } from '@/tipos'
import { fmtCarga, fmtPlacas } from './formatos'
import type { PlanoBase } from './progressao'

export const KG: ConfigUnidade = { unidade: 'kg', kgPorPlaca: null }
export const PLACAS_MAX = 50
export const KG_POR_PLACA_MAX = 100

type ComCarga = Pick<Serie, 'cargaKg'> & { placas?: number | null }

export function configDaChave(
  perfil: Pick<Perfil, 'unidades'> | null | undefined,
  chave: string,
): ConfigUnidade {
  return perfil?.unidades?.[chave] ?? KG
}

export function valorNaUnidade(serie: ComCarga, unidade: Unidade): number | null {
  return unidade === 'placa' ? (serie.placas ?? null) : serie.cargaKg
}

export function naUnidade<T extends ComCarga>(series: T[], unidade: Unidade): T[] {
  if (unidade === 'kg') return series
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
): { cargaKg: number | null; placas: number | null } {
  if (config.unidade === 'kg') return { cargaKg: valor, placas: null }
  const placas = valor === null ? null : limitarPlacas(valor)
  return { placas, cargaKg: kgDasPlacas(placas, config.kgPorPlaca) }
}

export function converterSerie(
  serie: { cargaKg: number | null; placas?: number | null },
  config: ConfigUnidade,
): { cargaKg: number | null; placas: number | null } {
  if (config.unidade === 'kg') return { cargaKg: serie.cargaKg, placas: null }
  const temPlacas = serie.placas !== null && serie.placas !== undefined
  const placas = temPlacas
    ? (serie.placas ?? null)
    : serie.cargaKg !== null && config.kgPorPlaca
      ? limitarPlacas(serie.cargaKg / config.kgPorPlaca)
      : null
  return { placas, cargaKg: kgDasPlacas(placas, config.kgPorPlaca) }
}

export function cargaDeReserva(historico: ComCarga[], config: ConfigUnidade): number | null {
  for (let i = historico.length - 1; i >= 0; i--) {
    const s = historico[i]
    const valor = config.unidade === 'kg' ? s.cargaKg : converterSerie(s, config).placas
    if (valor !== null && valor > 0) return valor
  }
  return null
}

export function fmtNaUnidade(unidade: Unidade): (valor: number) => string {
  return unidade === 'placa' ? fmtPlacas : fmtCarga
}

export function planoNaUnidade<T extends PlanoBase>(plano: T, unidade: Unidade): T {
  if (unidade === 'kg') return plano
  return { ...plano, cargaInicialKg: null, incrementoKg: 1 }
}

export function rotuloUnidade(unidade: Unidade): string {
  return unidade === 'placa' ? 'placas' : 'kg'
}
