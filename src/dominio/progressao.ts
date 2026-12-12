import { somarDias, somarMeses } from './datas'
import { fmtCarga, numeroCarga } from './formatos'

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

export function volumeDaSerie(s: SerieBase): number {
  return s.cargaKg !== null && s.cargaKg > 0 ? s.cargaKg * (s.reps ?? 0) : 0
}

export function volume(series: SerieFeita[]): { volumeKg: number; repsTotal: number } {
  let volumeKg = 0
  let repsTotal = 0
  for (const s of series) {
    if (!s.feita) continue
    repsTotal += s.reps ?? 0
    volumeKg += volumeDaSerie(s)
  }
  return { volumeKg: Math.round(volumeKg), repsTotal }
}

export interface Maximos {
  e1rm: number
  carga: number
}

export function somarMaximos(max: Maximos | undefined, s: SerieBase): Maximos {
  const e = e1rm(s.cargaKg, s.reps)
  return {
    e1rm: Math.max(max?.e1rm ?? 0, e ?? 0),
    carga: Math.max(max?.carga ?? 0, s.cargaKg ?? 0),
  }
}

export function maximosAnteriores(anteriores: SerieBase[]): Maximos {
  return anteriores.reduce<Maximos>((m, s) => somarMaximos(m, s), { e1rm: 0, carga: 0 })
}

export function ehRecorde(serie: SerieBase, anteriores: SerieBase[]): boolean {
  return anteriores.length > 0 && ehRecordeSobre(serie, maximosAnteriores(anteriores))
}

export function ehRecordeSobre(serie: SerieBase, max: Maximos | undefined): boolean {
  if (!max) return false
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

export function sugestaoCarga(
  ultima: SerieFeita[],
  plano: PlanoBase,
  fmt: (carga: number) => string = fmtCarga,
): Sugestao | null {
  if (!ultima.length) return null
  const feitas = ultima.filter((s) => s.feita)
  if (!feitas.length) return null
  const cargas = new Set(feitas.map((s) => s.cargaKg))
  const cargaRef = feitas[feitas.length - 1].cargaKg
  if (cargaRef === null) return null

  if (plano.repsMin !== null && feitas.some((s) => s.reps !== null && s.reps < plano.repsMin!)) {
    return { tipo: 'manter', cargaKg: cargaRef, texto: `Mantenha ${fmt(cargaRef)}` }
  }
  if (plano.repsMax === null) return null
  const todasFeitas = ultima.length >= plano.series && ultima.every((s) => s.feita)
  const mesmaCarga = cargas.size === 1
  const bateuMax = feitas.every((s) => s.reps !== null && s.reps >= plano.repsMax!)
  if (todasFeitas && mesmaCarga && bateuMax) {
    const nova = cargaRef + plano.incrementoKg
    return { tipo: 'subir', cargaKg: nova, texto: `Tente ${fmt(nova)}` }
  }
  return null
}

export function preencher(
  plano: PlanoBase,
  ultimas: (SerieBase & { ordem: number })[],
  quantidade = plano.series,
  reserva: number | null = null,
): SerieBase[] {
  const ordenadas = [...ultimas].sort((a, b) => a.ordem - b.ordem)
  const semCarga = reserva ?? plano.cargaInicialKg
  return Array.from({ length: quantidade }, (_, i) => {
    const anterior = ordenadas[i] ?? ordenadas[ordenadas.length - 1]
    if (!anterior) return { cargaKg: semCarga, reps: plano.repsMax }
    const temCarga = anterior.cargaKg !== null && anterior.cargaKg > 0
    return { cargaKg: temCarga ? anterior.cargaKg : semCarga, reps: anterior.reps }
  })
}

export function textoUltima(
  series: SerieBase[],
  fmt: (carga: number) => string = fmtCarga,
): string | null {
  if (!series.length) return null
  const grupos: SerieBase[][] = []
  for (const s of series) {
    const atual = grupos.at(-1)
    if (atual && atual[0].cargaKg === s.cargaKg) atual.push(s)
    else grupos.push([s])
  }
  return grupos
    .map((g) => {
      const carga = g[0].cargaKg
      const reps = g.map((s) => s.reps ?? '–').join(', ')
      return carga !== null && carga > 0 ? `${fmt(carga)} × ${reps}` : `${reps} reps`
    })
    .join(' · ')
}

export interface SerieHistorico extends SerieFeita {
  sessaoId: string
  chave: string
  ordem: number
}

export interface SessaoHistorico {
  id: string
  data: string
  status: string
  inicio: string | null
}

export interface PontoExercicio {
  sessaoId: string
  data: string
  e1rm: number | null
  cargaKg: number | null
  volumeKg: number
  series: SerieBase[]
  recorde: SerieBase | null
}

const memoHistorico = new WeakMap<object, WeakMap<object, Map<string, PontoExercicio[]>>>()

export function historicoPorChave(
  sessoes: SessaoHistorico[],
  series: SerieHistorico[],
): Map<string, PontoExercicio[]> {
  let porSessoes = memoHistorico.get(series)
  if (!porSessoes) memoHistorico.set(series, (porSessoes = new WeakMap()))
  const salvo = porSessoes.get(sessoes)
  if (salvo) return salvo
  const resultado = calcularHistorico(sessoes, series)
  porSessoes.set(sessoes, resultado)
  return resultado
}

function calcularHistorico(
  sessoes: SessaoHistorico[],
  series: SerieHistorico[],
): Map<string, PontoExercicio[]> {
  const porSessao = new Map<string, SerieHistorico[]>()
  for (const s of series) {
    if (!s.feita) continue
    const lista = porSessao.get(s.sessaoId) ?? []
    lista.push(s)
    porSessao.set(s.sessaoId, lista)
  }
  const ordenadas = sessoes
    .filter((s) => s.status === 'concluida' && porSessao.has(s.id))
    .sort((a, b) => a.data.localeCompare(b.data) || (a.inicio ?? '').localeCompare(b.inicio ?? ''))
  const maximos = new Map<string, Maximos>()
  const resultado = new Map<string, PontoExercicio[]>()
  for (const sessao of ordenadas) {
    const porChave = new Map<string, SerieHistorico[]>()
    for (const s of porSessao.get(sessao.id)!) {
      const lista = porChave.get(s.chave) ?? []
      lista.push(s)
      porChave.set(s.chave, lista)
    }
    for (const [chave, lista] of porChave) {
      const ordenada = [...lista].sort((a, b) => a.ordem - b.ordem)
      const melhor = melhorSerie(ordenada)
      const antes = maximos.get(chave)
      const recorde = melhorSerie(ordenada.filter((s) => ehRecordeSobre(s, antes)))
      const ponto: PontoExercicio = {
        sessaoId: sessao.id,
        data: sessao.data,
        e1rm: melhor ? e1rm(melhor.cargaKg, melhor.reps) : null,
        cargaKg: melhor?.cargaKg ?? null,
        volumeKg: volume(ordenada).volumeKg,
        series: ordenada.map((s) => ({ cargaKg: s.cargaKg, reps: s.reps })),
        recorde: recorde ? { cargaKg: recorde.cargaKg, reps: recorde.reps } : null,
      }
      const pontos = resultado.get(chave)
      if (pontos) pontos.push(ponto)
      else resultado.set(chave, [ponto])
      maximos.set(chave, ordenada.reduce<Maximos | undefined>(somarMaximos, antes)!)
    }
  }
  return resultado
}

export function variacaoPct(pontos: PontoExercicio[]): number | null {
  const comE1rm = pontos.filter((p) => p.e1rm !== null)
  if (comE1rm.length < 2) return null
  const primeiro = comE1rm[0].e1rm!
  const ultimo = comE1rm[comE1rm.length - 1].e1rm!
  return Math.round(((ultimo - primeiro) / primeiro) * 100)
}

export type Periodo = '4s' | '12s' | '6m' | 'tudo'

export function desdeDoPeriodo(periodo: Periodo, hoje: string): string | null {
  if (periodo === '4s') return somarDias(hoje, -27)
  if (periodo === '12s') return somarDias(hoje, -83)
  if (periodo === '6m') return somarMeses(hoje, -6)
  return null
}

export function noPeriodo(pontos: PontoExercicio[], periodo: Periodo, hoje: string) {
  const desde = desdeDoPeriodo(periodo, hoje)
  return desde ? pontos.filter((p) => p.data >= desde && p.data <= hoje) : pontos
}

export function textoSeries(series: SerieBase[]): string {
  return series
    .map((s) => `${s.cargaKg === null ? '–' : numeroCarga(s.cargaKg)}×${s.reps ?? '–'}`)
    .join(', ')
}
