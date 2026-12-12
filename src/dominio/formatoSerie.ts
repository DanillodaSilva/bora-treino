import type { Queda } from '@/tipos'

export type FormatoSerie = 'carga' | 'corpo' | 'tempo'

export interface ValoresSerie {
  cargaKg: number | null
  reps: number | null
  placas?: number | null
  corpoKg?: number | null
  ajusteKg?: number | null
  segundos?: number | null
  quedas?: Queda[]
}

export const SEGUNDOS_PADRAO = 30
export const SEGUNDOS_MIN = 5
export const SEGUNDOS_MAX = 600
export const PASSO_SEGUNDOS = 5
export const FAIXA_PADRAO = { segMin: 30, segMax: 45 }

type Marcadores = Pick<ValoresSerie, 'ajusteKg' | 'segundos'>

export function formatoDaSerie(s: Marcadores): FormatoSerie {
  if (s.segundos !== null && s.segundos !== undefined) return 'tempo'
  return s.ajusteKg !== null && s.ajusteKg !== undefined ? 'corpo' : 'carga'
}

export function ajusteDaSerie(
  s: Pick<ValoresSerie, 'corpoKg' | 'ajusteKg'> & { cargaKg: number | null },
): number | null {
  if (s.ajusteKg === null || s.ajusteKg === undefined) return null
  if (s.corpoKg === null || s.corpoKg === undefined || s.cargaKg === null) return s.ajusteKg
  const esperada = Math.max(0, s.corpoKg + s.ajusteKg)
  if (Math.abs(esperada - s.cargaKg) < 0.005) return s.ajusteKg
  return Math.round((s.cargaKg - s.corpoKg) * 100) / 100
}

export function limitarSegundos(n: number): number {
  if (!Number.isFinite(n) || n < 1) return 1
  return Math.min(SEGUNDOS_MAX, Math.floor(n))
}

export function alvoDeTempo(
  plano: { segMin?: number | null; segMax?: number | null } | null | undefined,
): number {
  return plano?.segMax ?? plano?.segMin ?? SEGUNDOS_PADRAO
}
