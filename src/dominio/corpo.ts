import type { DataISO, Pesagem } from '@/tipos'
import { diferencaDias, somarDias } from './datas'

export function umaCasa(x: number): number {
  return Math.round(x * 10) / 10
}

export function imc(pesoKg: number, alturaCm: number): number {
  const m = alturaCm / 100
  return umaCasa(pesoKg / (m * m))
}

export function faixaImc(valor: number): string {
  if (valor < 18.5) return 'Abaixo de 18,5'
  if (valor < 25) return 'Entre 18,5 e 24,9'
  if (valor < 30) return 'Entre 25 e 29,9'
  return '30 ou mais'
}

type PesagemBase = Pick<Pesagem, 'data' | 'pesoKg'>

function ordenar<T extends PesagemBase>(pesagens: T[]): T[] {
  return [...pesagens].sort((a, b) => a.data.localeCompare(b.data))
}

export function mediaMovel<T extends PesagemBase>(pesagens: T[]): (T & { media: number })[] {
  const lista = ordenar(pesagens)
  return lista.map((p) => {
    const desde = somarDias(p.data, -6)
    const janela = lista.filter((q) => q.data >= desde && q.data <= p.data)
    return { ...p, media: umaCasa(janela.reduce((s, q) => s + q.pesoKg, 0) / janela.length) }
  })
}

export function pesoAtual(pesagens: PesagemBase[]): number | null {
  const lista = ordenar(pesagens)
  return lista.length ? lista[lista.length - 1].pesoKg : null
}

export function variacaoTotal(pesagens: PesagemBase[]): number | null {
  const lista = ordenar(pesagens)
  if (lista.length < 2) return null
  return umaCasa(lista[lista.length - 1].pesoKg - lista[0].pesoKg)
}

export function variacao30(pesagens: PesagemBase[], hoje: DataISO): number | null {
  const lista = ordenar(pesagens)
  if (lista.length < 2) return null
  const alvo = somarDias(hoje, -30)
  let melhor: PesagemBase | null = null
  for (const p of lista) {
    const distancia = Math.abs(diferencaDias(p.data, alvo))
    if (distancia > 7) continue
    if (!melhor || distancia < Math.abs(diferencaDias(melhor.data, alvo))) melhor = p
  }
  if (!melhor) return null
  return umaCasa(lista[lista.length - 1].pesoKg - melhor.pesoKg)
}

export function faltaMeta(atual: number, meta: number | null): number | null {
  if (meta === null) return null
  return umaCasa(atual - meta)
}
