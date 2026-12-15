const MENOS = '−'

const peso = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const carga = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
const inteiro = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 })

export function normalizarNome(nome: string): string {
  return nome
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
}

export function numeroPeso(kg: number): string {
  return peso.format(kg)
}

export function fmtPeso(kg: number): string {
  return `${peso.format(kg)} kg`
}

export function numeroCarga(kg: number): string {
  return carga.format(kg)
}

export function fmtPlacas(n: number): string {
  return n === 1 ? '1 placa' : `${inteiro.format(n)} placas`
}

export function fmtCarga(kg: number): string {
  return `${carga.format(kg)} kg`
}

export function noExercicio(nome: string): string {
  const [primeira] = nome.split(' ')
  const comeco = /^.[A-ZÀ-Ý]/.test(nome) ? nome[0] : nome.charAt(0).toLowerCase()
  return `${/(a|ão|ãe)$/i.test(primeira) ? 'na' : 'no'} ${comeco}${nome.slice(1)}`
}

export function fmtTempo(segundos: number): string {
  const s = Math.max(0, Math.round(segundos))
  return s < 60 ? `${s} s` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function fmtFaixaTempo(min: number | null, max: number | null): string | null {
  const de = min ?? max
  const ate = max ?? min
  if (de === null || ate === null) return null
  if (de === ate) return fmtTempo(ate)
  return ate < 60 ? `${de} a ${ate} s` : `${fmtTempo(de)} a ${fmtTempo(ate)}`
}

export function fmtFaixa(e: {
  tipo?: 'reps' | 'tempo'
  segMin?: number | null
  segMax?: number | null
  repsMin: number | null
  repsMax: number | null
  repsTexto?: string | null
}): string | null {
  if (e.tipo === 'tempo') return fmtFaixaTempo(e.segMin ?? null, e.segMax ?? null)
  if (e.repsMin !== null && e.repsMax !== null && e.repsMin !== e.repsMax) {
    return `${e.repsMin}–${e.repsMax}`
  }
  const reps = e.repsMax ?? e.repsMin
  return reps === null ? e.repsTexto || null : String(reps)
}

export function fmtAjuste(kg: number): string {
  if (kg === 0) return 'Corpo'
  return `Corpo ${kg > 0 ? '+' : MENOS}${carga.format(Math.abs(kg))} kg`
}

export function fmtVolume(kg: number): string {
  return `${inteiro.format(Math.round(kg))} kg`
}

export function fmtInteiro(n: number): string {
  return inteiro.format(Math.round(n))
}

export function fmtSeries(n: number, porSemana = false): string {
  if (porSemana) return `${peso.format(n)} séries por semana`
  return n === 1 ? '1 série' : `${inteiro.format(n)} séries`
}

export function fmtPct(n: number): string {
  return `${inteiro.format(Math.round(n))}%`
}

export function fmtVariacao(n: number, casas = 1): string {
  const f = new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })
  const arredondado = Number(n.toFixed(casas))
  if (arredondado === 0) return f.format(0)
  return `${arredondado > 0 ? '+' : MENOS}${f.format(Math.abs(arredondado))}`
}

export function caixaDeFrase(texto: string): string {
  const t = texto.trim().toLocaleLowerCase('pt-BR')
  return t.charAt(0).toLocaleUpperCase('pt-BR') + t.slice(1)
}
