import { SEGUNDOS_MAX, SEGUNDOS_MIN } from '../dominio/formatoSerie.ts'
import { MAX_NO_CONJUNTO } from '../dominio/ordem.ts'
import type { DataISO, DiaSemana } from '../tipos/index.ts'

export interface Avisos {
  lista: string[]
}

export const novosAvisos = (): Avisos => ({ lista: [] })

export function semAcentos(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '')
}

export function vazio(texto: string | null | undefined): boolean {
  return texto === null || texto === undefined || /^\s*[-–—]?\s*$/.test(texto)
}

function numeroBr(texto: string): number | null {
  const m = texto.match(/\d+(?:[.,]\d+)?/)
  if (!m) return null
  const n = Number(m[0].replace(',', '.'))
  return Number.isFinite(n) ? n : null
}

function foraDaFaixa(
  valor: number | null,
  min: number,
  max: number,
  rotulo: string,
  contexto: string,
  avisos?: Avisos,
): number | null {
  if (valor === null) return null
  if (valor < min || valor > max) {
    avisos?.lista.push(`${contexto}: ${rotulo} "${valor}" fora de ${min}–${max}, descartado`)
    return null
  }
  return valor
}

export function normalizarSeries(texto: string | null | undefined, contexto = '', avisos?: Avisos) {
  if (vazio(texto)) return null
  const n = numeroBr(texto!)
  return foraDaFaixa(n === null ? null : Math.round(n), 1, 10, 'séries', contexto, avisos)
}

export interface Reps {
  repsMin: number | null
  repsMax: number | null
  repsTexto: string | null
  tipo?: 'tempo'
  segMin?: number
  segMax?: number
}

export interface FaixaTempo {
  segMin: number
  segMax: number
}

const UNIDADE_SEG = '(?:segundos?|segs?|s)'
const UM_TEMPO = `(?:\\d{1,2}:\\d{2}|\\d{1,2}\\s*min(?:utos?)?(?:\\s*\\d{1,2}\\s*${UNIDADE_SEG}?)?|\\d{1,3}\\s*${UNIDADE_SEG})`
const RE_TEMPO = new RegExp(
  `^(?:(\\d{1,3}|${UM_TEMPO})\\s*(?:-|–|—|a|à|até)\\s*)?(${UM_TEMPO})$`,
  'i',
)
export const RE_SERIES_TEMPO = new RegExp(
  `(\\d{1,2})\\s*[x×]\\s*((?:\\d{1,3}(?:[-–]|\\s+a\\s+))?${UM_TEMPO})(?![\\p{L}\\d])`,
  'iu',
)

function segundosDe(texto: string): number {
  const t = texto.toLowerCase()
  const relogio = t.match(/^(\d+):(\d+)$/)
  if (relogio) return Number(relogio[1]) * 60 + Number(relogio[2])
  const minutos = t.match(/^(\d+)\s*min\D*(\d*)/)
  if (minutos) return Number(minutos[1]) * 60 + Number(minutos[2] || 0)
  return parseInt(t, 10)
}

export function lerTempo(texto: string | null | undefined): FaixaTempo | null {
  const m = texto?.trim().match(RE_TEMPO)
  if (!m) return null
  const ate = segundosDe(m[2])
  const semUnidade = /^\d+$/.test(m[1] ?? '')
  const emMinutos = /^\d+\s*min\D*$/i.test(m[2])
  const de = m[1] ? segundosDe(m[1]) * (semUnidade && emMinutos ? 60 : 1) : ate
  const [segMin, segMax] = de <= ate ? [de, ate] : [ate, de]
  return segMin >= SEGUNDOS_MIN && segMax <= SEGUNDOS_MAX ? { segMin, segMax } : null
}

export function separarJuncao(texto: string): { nome: string; juntaComAnterior?: true } {
  const m = texto.trim().match(/^\+\s*(.*)$/)
  return m ? { nome: m[1], juntaComAnterior: true } : { nome: texto.trim() }
}

export function avisarConjuntoGrande(
  letra: string,
  exercicios: { juntaComAnterior?: boolean }[],
  avisos: Avisos,
): void {
  let tamanho = 0
  for (const e of exercicios) {
    tamanho = e.juntaComAnterior ? tamanho + 1 : 1
    if (tamanho === MAX_NO_CONJUNTO + 1)
      avisos.lista.push(`Treino ${letra}: bi-set com mais de ${MAX_NO_CONJUNTO} foi separado`)
  }
}

export function normalizarReps(
  texto: string | null | undefined,
  contexto = '',
  avisos?: Avisos,
): Reps {
  const nulo = { repsMin: null, repsMax: null, repsTexto: null }
  if (vazio(texto)) return nulo
  const t = texto!.trim()
  const tempo = lerTempo(t)
  if (tempo) return { ...nulo, tipo: 'tempo', ...tempo }
  const faixa = t.match(/^(\d{1,3})\s*(?:-|–|—|a|à|\/|até)\s*(\d{1,3})$/i)
  if (faixa) {
    let min = foraDaFaixa(Number(faixa[1]), 1, 100, 'repetições', contexto, avisos)
    let max = foraDaFaixa(Number(faixa[2]), 1, 100, 'repetições', contexto, avisos)
    if (min !== null && max !== null && min > max) [min, max] = [max, min]
    return { repsMin: min ?? max, repsMax: max ?? min, repsTexto: null }
  }
  const unico = t.match(/^(\d{1,3})(?:\s*reps?)?$/i)
  if (unico) {
    const n = foraDaFaixa(Number(unico[1]), 1, 100, 'repetições', contexto, avisos)
    return { repsMin: n, repsMax: n, repsTexto: null }
  }
  if (/falha|m[aá]x|livre|tempo/i.test(t) || !/\d/.test(t)) return { ...nulo, repsTexto: t }
  return { ...nulo, repsTexto: t }
}

export function normalizarDescanso(
  texto: string | null | undefined,
  contexto = '',
  avisos?: Avisos,
): number | null {
  if (vazio(texto)) return null
  const t = semAcentos(texto!.toLowerCase())
    .replace(/descanso/g, '')
    .trim()
  let seg: number
  const minSeg = t.match(/^(\d{1,2})\s*(?::|min|m|')\s*(\d{1,2})\s*(?:s|seg|")?$/)
  const soMin = t.match(/^(\d{1,2}(?:[.,]\d+)?)\s*(?:min|minutos?)$/)
  const soSeg = t.match(/^(\d{1,4})\s*(?:s|seg|segundos?|")?$/)
  if (minSeg) seg = Number(minSeg[1]) * 60 + Number(minSeg[2])
  else if (soMin) seg = Math.round(Number(soMin[1].replace(',', '.')) * 60)
  else if (soSeg) seg = Number(soSeg[1])
  else return null
  return foraDaFaixa(seg, 0, 600, 'descanso', contexto, avisos)
}

export function normalizarCarga(
  texto: string | null | undefined,
  contexto = '',
  avisos?: Avisos,
): number | null {
  if (vazio(texto)) return null
  const n = numeroBr(texto!)
  if (n === null) return null
  return foraDaFaixa(Math.round(n * 100) / 100, 0, 500, 'carga', contexto, avisos)
}

const NOMES_DIA: [RegExp, DiaSemana][] = [
  [/^(segunda|seg|2a?)$/, 1],
  [/^(terca|ter|3a?)$/, 2],
  [/^(quarta|qua|4a?)$/, 3],
  [/^(quinta|qui|5a?)$/, 4],
  [/^(sexta|sex|6a?)$/, 5],
  [/^(sabado|sab)$/, 6],
  [/^(domingo|dom)$/, 7],
]

function diaDoToken(token: string): DiaSemana | null {
  const t = token.replace(/-?feira$/, '').replace(/ª/g, 'a')
  for (const [re, d] of NOMES_DIA) if (re.test(t)) return d
  return null
}

const SEPARADOR = /^(,|;|\/|e|\||\+|&)$/
const INTERVALO = /^(a|ate|-|–|—)$/

function tokensDias(texto: string): string[] {
  return semAcentos(texto.toLowerCase())
    .replace(/ª/g, 'a')
    .replace(/-feira/g, '')
    .split(/(\s+|,|;|\/|\||\+|&|–|—)/)
    .map((t) => t.trim())
    .filter(Boolean)
}

export function normalizarDias(texto: string | null | undefined): DiaSemana[] {
  if (vazio(texto)) return []
  const tokens = tokensDias(texto!)
  const dias = new Set<DiaSemana>()
  for (let i = 0; i < tokens.length; i++) {
    const d = diaDoToken(tokens[i])
    if (d === null) continue
    if (INTERVALO.test(tokens[i + 1] ?? '')) {
      const fim = diaDoToken(tokens[i + 2] ?? '')
      if (fim !== null && fim >= d) {
        for (let x = d; x <= fim; x++) dias.add(x as DiaSemana)
        i += 2
        continue
      }
    }
    dias.add(d)
  }
  return [...dias].sort((a, b) => a - b)
}

export function soDias(texto: string): boolean {
  const tokens = tokensDias(texto.replace(/^dias?\s*:?/i, ''))
  if (!tokens.length) return false
  let algum = false
  for (const t of tokens) {
    if (diaDoToken(t) !== null) algum = true
    else if (!SEPARADOR.test(t) && !INTERVALO.test(t)) return false
  }
  return algum
}

export function normalizarData(texto: string | null | undefined): DataISO | null {
  if (vazio(texto)) return null
  const m = texto!.trim().match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/)
  if (!m) return null
  const ano = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3])
  const mes = Number(m[2])
  const dia = Number(m[1])
  const data = new Date(ano, mes - 1, dia)
  if (data.getFullYear() !== ano || data.getMonth() !== mes - 1 || data.getDate() !== dia)
    return null
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}
