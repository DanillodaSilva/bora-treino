import type { Pesagem, Queda } from '@/tipos'
import { noCatalogo } from './equivalentes'
import { arredondarMeio } from './progressao'

export const AJUSTE_MAX = 150
export const PCT_MIN = 10
export const PCT_MAX = 100

const PCT_DO_CORPO: Record<string, number> = {
  'flexao de braco': 65,
  'mergulho no banco': 60,
  'agachamento sem peso': 85,
  'afundo sem peso': 85,
  'elevacao pelvica no chao': 50,
  'abdominal supra': 35,
  'elevacao de pernas': 35,
}

const CHAVE_BARRA_COM_ELASTICO = 'barra fixa com elastico'

export type CargaDoCorpo = {
  corpoKg: number | null
  ajusteKg: number
  cargaKg: number | null
}

export function usaPesoDoCorpo(nome: string): boolean {
  const item = noCatalogo(nome)
  if (!item || item.porTempo) return false
  return item.equipamento === 'peso_corporal' || item.chave === CHAVE_BARRA_COM_ELASTICO
}

export function pctDoCorpo(nome: string): number {
  return PCT_DO_CORPO[noCatalogo(nome)?.chave ?? ''] ?? PCT_MAX
}

export function pesoNaData(
  pesagens: Pick<Pesagem, 'data' | 'pesoKg'>[],
  data: string,
): number | null {
  let antes: Pick<Pesagem, 'data' | 'pesoKg'> | null = null
  let depois: Pick<Pesagem, 'data' | 'pesoKg'> | null = null
  for (const p of pesagens) {
    if (p.data <= data) {
      if (!antes || p.data > antes.data) antes = p
    } else if (!depois || p.data < depois.data) depois = p
  }
  return (antes ?? depois)?.pesoKg ?? null
}

export function limitarAjuste(n: number): number {
  if (!Number.isFinite(n)) return 0
  const arredondado = Math.round(n * 100) / 100
  return Math.min(AJUSTE_MAX, Math.max(-AJUSTE_MAX, arredondado)) || 0
}

export function cargaEfetiva(corpoKg: number | null, ajusteKg: number): number | null {
  return corpoKg === null ? null : Math.round(Math.max(0, corpoKg + ajusteKg) * 100) / 100
}

export function cargaDoCorpo(
  pesoKg: number | null,
  pctCorpo: number | null | undefined,
  ajuste: number | null,
): CargaDoCorpo {
  const ajusteKg = limitarAjuste(ajuste ?? 0)
  const corpoKg = pesoKg === null ? null : arredondarMeio((pesoKg * (pctCorpo ?? PCT_MAX)) / 100)
  return { corpoKg, ajusteKg, cargaKg: cargaEfetiva(corpoKg, ajusteKg) }
}

export function comAjuste(
  s: { quedas?: Queda[] },
  corpoKg: number | null,
  ajuste: number | null,
): CargaDoCorpo & { quedas?: Queda[] } {
  const ajusteKg = limitarAjuste(ajuste ?? 0)
  const quedas = quedasComCorpo(s.quedas, corpoKg)
  return {
    corpoKg,
    ajusteKg,
    cargaKg: cargaEfetiva(corpoKg, ajusteKg),
    ...(quedas?.length && { quedas }),
  }
}

export function quedasComCorpo(quedas: Queda[] | undefined, corpoKg: number | null) {
  return quedas?.map((q) => ({ ...q, cargaKg: cargaEfetiva(corpoKg, q.ajusteKg ?? 0) }))
}
