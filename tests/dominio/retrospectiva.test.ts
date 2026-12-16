import { describe, expect, it } from 'vitest'
import { somarDias } from '@/dominio/datas'
import {
  anosComRetrospectiva,
  retrospectiva,
  retrospectivaParaAvisar,
  type EntradaRetrospectiva,
} from '@/dominio/retrospectiva'

type Sessoes = EntradaRetrospectiva['sessoes']
type Series = EntradaRetrospectiva['series']

const sessao = (data: string, extra: Partial<Sessoes[number]> = {}): Sessoes[number] => ({
  id: data,
  data,
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T10:00:00.000Z`,
  fim: `${data}T11:00:00.000Z`,
  ...extra,
})
const serie = (data: string, cargaKg: number, extra: Partial<Series[number]> = {}) =>
  ({
    sessaoId: data,
    chave: 'supino',
    nomeExercicio: 'Supino reto',
    grupo: 'peito',
    cargaKg,
    reps: 1,
    feita: true,
    ...extra,
  }) as Series[number]

const doAno = (datas: string[], cargas: number[], extra: Partial<EntradaRetrospectiva> = {}) =>
  retrospectiva({
    ano: 2026,
    hoje: '2026-12-20',
    sessoes: datas.map((d) => sessao(d)),
    series: datas.map((d, i) => serie(d, cargas[i] ?? 80)),
    diasPorSemana: 1,
    ...extra,
  })
const dias = (n: number, passo: number) =>
  Array.from({ length: n }, (_, i) => somarDias('2026-03-02', i * passo))

describe('retrospectiva', () => {
  it('aparece com 10 treinos e não com 9', () => {
    const todas = dias(10, 1).map((d) => sessao(d))
    expect(anosComRetrospectiva(todas.slice(1))).toEqual([])
    expect(anosComRetrospectiva(todas)).toEqual([{ ano: 2026, treinos: 10 }])
  })

  it('o cartão aparece de 15 de dezembro a 31 de janeiro', () => {
    const todas = dias(10, 1).map((d) => sessao(d))
    const avisa = (hoje: string, vistos: string[] = []) =>
      retrospectivaParaAvisar(todas, vistos, hoje)
    expect(avisa('2026-12-14')).toBeNull()
    expect(avisa('2026-12-15')).toBe(2026)
    expect(avisa('2027-01-31')).toBe(2026)
    expect(avisa('2027-02-01')).toBeNull()
    expect(avisa('2026-12-20', ['2026'])).toBeNull()
  })

  it('maior evolução do começo para o fim do ano', () => {
    const r = doAno(dias(6, 12), [80, 78, 79, 88, 92, 90])
    expect(r.evolucao).toMatchObject({ nome: 'Supino reto', pct: 15 })
    expect(doAno(dias(5, 15), [80, 82, 85, 88, 92]).evolucao).toBeNull()
    expect(doAno(dias(6, 11), [80, 78, 85, 88, 92, 90]).evolucao).toBeNull()
    expect(doAno(dias(6, 12), [92, 90, 85, 84, 80, 80]).evolucao).toBeNull()
  })

  it('série leve fica fora da evolução', () => {
    const datas = dias(6, 12)
    const r = doAno(datas, [], {
      series: datas.map((d, i) => serie(d, 80 + i, i === 5 ? { leve: true } : {})),
    })
    expect(r.evolucao).toBeNull()
  })

  it('treino de 6 horas conta 4', () => {
    const r = doAno([], [], {
      sessoes: [sessao('2026-05-04', { fim: '2026-05-04T16:00:00.000Z' })],
      series: [],
    })
    expect(r.horas).toBe(4)
  })

  it('no empate, o mês com mais dias é o mais recente', () => {
    expect(doAno(['2026-04-01', '2026-06-01'], []).mes).toEqual({ mes: '2026-06', dias: 1 })
  })

  it('a sequência usa só semanas que começam no ano', () => {
    const semanas = ['2025-12-30', '2026-01-02', '2026-01-06', '2026-01-13', '2026-01-27']
    expect(doAno(semanas, []).semanas).toBe(2)
  })

  it('cardio aparece com 60 minutos', () => {
    const com = (cardioMin: number) =>
      doAno([], [], { sessoes: [sessao('2026-05-04', { cardioMin })], series: [] }).cardio
    expect(com(59)).toBeNull()
    expect(com(60)).toEqual({ minutos: 60, km: 0 })
  })
})
