export const COR = {
  serie1: 'var(--grafico-1)',
  serie2: 'var(--grafico-2)',
  grade: 'var(--border)',
  texto: 'var(--muted-foreground)',
  superficie: 'var(--card)',
  meta: 'var(--muted-foreground)',
} as const

export const EIXO = {
  tick: { fill: COR.texto, fontSize: 11 },
  tickLine: false,
  axisLine: { stroke: COR.grade },
} as const

export const DURACAO_DESENHO = 600

export interface SerieGrafico {
  chave: string
  nome: string
  cor: string
  linha?: boolean
  pontos?: boolean
}

export function marcasLimpas(maximo: number, alvo = 4): number[] {
  if (!(maximo > 0)) return [0, 1]
  const bruto = maximo / alvo
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? bruto
  const topo = Math.ceil(maximo / passo) * passo
  return Array.from(
    { length: Math.round(topo / passo) + 1 },
    (_, i) => Math.round(i * passo * 100) / 100,
  )
}

export function larguraEixo(rotulos: string[]): number {
  const maior = Math.max(0, ...rotulos.map((r) => r.length))
  return Math.max(32, Math.ceil(maior * 6.6) + 10)
}
