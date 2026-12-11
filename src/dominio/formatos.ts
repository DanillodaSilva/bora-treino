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
