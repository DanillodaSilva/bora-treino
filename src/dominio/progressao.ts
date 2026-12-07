import { fmtCarga } from './formatos'

export interface SerieBase {
  cargaKg: number | null
  reps: number | null
}

export interface SerieFeita extends SerieBase {
  feita: boolean
}

export interface PlanoBase {
  series: number
  repsMin: number | null
  repsMax: number | null
  cargaInicialKg: number | null
  incrementoKg: number
}

export function arredondarMeio(x: number): number {
  return Math.round(x * 2) / 2
}

export function e1rm(carga: number | null, reps: number | null): number | null {
  if (carga === null || carga <= 0 || reps === null || reps <= 0 || reps > 12) return null
  if (reps === 1) return carga
  return arredondarMeio(carga * (1 + reps / 30))
}

export function melhorSerie<T extends SerieFeita>(series: T[]): T | null {
  const feitas = series.filter((s) => s.feita)
  if (!feitas.length) return null
  const comE1rm = feitas.filter((s) => e1rm(s.cargaKg, s.reps) !== null)
  if (comE1rm.length) {
    return comE1rm.reduce((a, b) => (e1rm(b.cargaKg, b.reps)! > e1rm(a.cargaKg, a.reps)! ? b : a))
  }
  return feitas.reduce((a, b) => {
    const ca = a.cargaKg ?? 0
    const cb = b.cargaKg ?? 0
    if (cb !== ca) return cb > ca ? b : a
    return (b.reps ?? 0) > (a.reps ?? 0) ? b : a
  })
}

export function volume(series: SerieFeita[]): { volumeKg: number; repsTotal: number } {
  let volumeKg = 0
  let repsTotal = 0
  for (const s of series) {
    if (!s.feita) continue
    const reps = s.reps ?? 0
    repsTotal += reps
    if (s.cargaKg !== null && s.cargaKg > 0) volumeKg += reps * s.cargaKg
  }
  return { volumeKg: Math.round(volumeKg), repsTotal }
}

export function maximosAnteriores(anteriores: SerieBase[]): { e1rm: number; carga: number } {
  let maxE1rm = 0
  let maxCarga = 0
  for (const s of anteriores) {
    const e = e1rm(s.cargaKg, s.reps)
    if (e !== null && e > maxE1rm) maxE1rm = e
    if (s.cargaKg !== null && s.cargaKg > maxCarga) maxCarga = s.cargaKg
  }
  return { e1rm: maxE1rm, carga: maxCarga }
}

export function ehRecorde(serie: SerieBase, anteriores: SerieBase[]): boolean {
  if (!anteriores.length) return false
  const max = maximosAnteriores(anteriores)
  const e = e1rm(serie.cargaKg, serie.reps)
  if (e !== null && e > max.e1rm) return true
  return (
    serie.cargaKg !== null &&
    serie.cargaKg > 0 &&
    (serie.reps ?? 0) > 0 &&
    serie.cargaKg > max.carga
  )
}

export interface Sugestao {
  tipo: 'subir' | 'manter'
  cargaKg: number
  texto: string
}

export function sugestaoCarga(ultima: SerieFeita[], plano: PlanoBase): Sugestao | null {
  if (!ultima.length) return null
  const feitas = ultima.filter((s) => s.feita)
  if (!feitas.length) return null
  const cargas = new Set(feitas.map((s) => s.cargaKg))
  const cargaRef = feitas[feitas.length - 1].cargaKg
  if (cargaRef === null) return null

  if (plano.repsMin !== null && feitas.some((s) => s.reps !== null && s.reps < plano.repsMin!)) {
    return { tipo: 'manter', cargaKg: cargaRef, texto: `Mantenha ${fmtCarga(cargaRef)}` }
  }
  if (plano.repsMax === null) return null
  const todasFeitas = ultima.length >= plano.series && ultima.every((s) => s.feita)
  const mesmaCarga = cargas.size === 1
  const bateuMax = feitas.every((s) => s.reps !== null && s.reps >= plano.repsMax!)
  if (todasFeitas && mesmaCarga && bateuMax) {
    const nova = cargaRef + plano.incrementoKg
    return { tipo: 'subir', cargaKg: nova, texto: `Tente ${fmtCarga(nova)}` }
  }
  return null
}

export function preencher(
  plano: PlanoBase,
  ultimas: (SerieBase & { ordem: number })[],
  quantidade = plano.series,
): SerieBase[] {
  const ordenadas = [...ultimas].sort((a, b) => a.ordem - b.ordem)
  return Array.from({ length: quantidade }, (_, i) => {
    const anterior = ordenadas[i] ?? ordenadas[ordenadas.length - 1]
    if (anterior) return { cargaKg: anterior.cargaKg, reps: anterior.reps }
    return { cargaKg: plano.cargaInicialKg, reps: plano.repsMax }
  })
}

export function textoUltima(series: SerieBase[]): string | null {
  if (!series.length) return null
  const carga = series[0].cargaKg
  const reps = series.map((s) => s.reps ?? '–').join(', ')
  return carga !== null && carga > 0 ? `${fmtCarga(carga)} × ${reps}` : `${reps} reps`
}
