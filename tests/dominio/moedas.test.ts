import { describe, expect, it } from 'vitest'
import {
  bonusSequencia,
  moedasCardio,
  moedasDaSessao,
  moedasGanhas,
  moedasPorDia,
  saldoMoedas,
} from '@/dominio/moedas'

let n = 0
function sessao(data: string, extra: { cardioMin?: number | null; status?: string } = {}) {
  n += 1
  return {
    id: `s${n}`,
    data,
    status: (extra.status ?? 'concluida') as 'concluida' | 'em_andamento',
    cardioMin: extra.cardioMin ?? null,
  }
}

describe('moedas', () => {
  it('cada dia com treino concluído vale 10, mesmo com dois treinos no dia', () => {
    const r = moedasPorDia([sessao('2026-12-01'), sessao('2026-12-01')], 6)
    expect(r).toHaveLength(1)
    expect(r[0]).toMatchObject({ treino: 10, sequencia: 0, meta: 0, cardio: 0, total: 10 })
  })

  it('treino em andamento não conta', () => {
    expect(moedasGanhas([sessao('2026-12-01', { status: 'em_andamento' })], 6)).toBe(0)
  })

  it('dias seguidos dão +2 a partir do 2º dia, até +10', () => {
    expect([1, 2, 3, 4, 5, 6, 9].map(bonusSequencia)).toEqual([0, 2, 4, 6, 8, 10, 10])
    const dias = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05', '2026-12-06']
    const r = moedasPorDia(
      dias.map((d) => sessao(d)),
      7,
    )
    expect(r.map((g) => g.diasSeguidos)).toEqual([1, 2, 3, 1, 2])
    expect(r.map((g) => g.sequencia)).toEqual([0, 2, 4, 0, 2])
  })

  it('bater a meta da semana dá +50 uma vez só', () => {
    const dias = ['2026-11-30', '2026-12-02', '2026-12-04', '2026-12-05']
    const r = moedasPorDia(
      dias.map((d) => sessao(d)),
      3,
    )
    expect(r.map((g) => g.meta)).toEqual([0, 0, 50, 0])
  })

  it('a meta conta de segunda a domingo', () => {
    const r = moedasPorDia([sessao('2026-12-06'), sessao('2026-12-07')], 2)
    expect(r.map((g) => g.meta)).toEqual([0, 0])
  })

  it('cardio dá 5, 10 ou 15 conforme o tempo', () => {
    expect([null, 5, 10, 19, 20, 29, 30, 60].map(moedasCardio)).toEqual([
      0, 0, 5, 5, 10, 10, 15, 15,
    ])
    const r = moedasPorDia([sessao('2026-12-01', { cardioMin: 45 })], 6)
    expect(r[0]).toMatchObject({ cardio: 15, total: 25 })
  })

  it('mostra quanto a sessão rendeu', () => {
    const lista = [
      sessao('2026-12-01'),
      sessao('2026-12-02'),
      sessao('2026-12-03', { cardioMin: 20 }),
    ]
    const r = moedasDaSessao(lista, 3, lista[2].id)
    expect(r.ganho).toBe(10 + 4 + 50 + 10)
    expect(r.detalhe).toMatchObject({ sequencia: 4, meta: 50, cardio: 10 })
  })

  it('segundo treino no dia só mostra o que acrescentou', () => {
    const lista = [sessao('2026-12-01'), sessao('2026-12-01', { cardioMin: 30 })]
    const r = moedasDaSessao(lista, 6, lista[1].id)
    expect(r.ganho).toBe(15)
    expect(r.detalhe).toMatchObject({ treino: 0, sequencia: 0, meta: 0, cardio: 15, total: 15 })
  })

  it('o saldo pode ficar negativo quando um treino é desfeito', () => {
    expect(saldoMoedas(120, 50)).toBe(70)
    expect(saldoMoedas(20, 50)).toBe(-30)
  })
})
