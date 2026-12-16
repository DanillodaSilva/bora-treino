import { describe, expect, it } from 'vitest'
import {
  cardioPorSemana,
  cardioPorTipo,
  comCardios,
  distanciaEstranha,
  fmtRitmo,
  soCardio,
  textoDoCardio,
  textoDoRitmo,
  textosDoCardio,
} from '@/dominio/cardio'
import { moedasDaSessao } from '@/dominio/moedas'
import type { Cardio, Sessao, TipoCardio } from '@/tipos'

const cardio = (tipo: TipoCardio, minutos: number, distanciaKm: number | null = null): Cardio => ({
  id: `${tipo}-${minutos}`,
  tipo,
  minutos,
  distanciaKm,
})

describe('cardio', () => {
  it('a soma dos minutos vai para cardioMin', () => {
    expect(comCardios([cardio('esteira', 20), cardio('bike', 10)]).cardioMin).toBe(30)
    expect(comCardios([])).toEqual({ cardios: undefined, cardioMin: null })
  })

  it('ritmo de cada tipo', () => {
    expect(textoDoRitmo(cardio('esteira', 25, 4.2))).toBe('5:57 min/km')
    expect(textoDoRitmo(cardio('bike', 30, 11.2))).toBe('22,4 km/h')
    expect(textoDoRitmo(cardio('remo', 9, 2))).toBe('2:15 /500 m')
    expect(textoDoRitmo(cardio('corda', 10, 2))).toBeNull()
  })

  it('59,6 segundos viram mais 1 minuto', () => {
    expect(fmtRitmo(359.6, 'corrida')).toBe('6:00 min/km')
  })

  it('texto do resumo, com e sem distância, e o cardio antigo', () => {
    expect(textoDoCardio(cardio('esteira', 25, 4.2))).toBe(
      'Esteira · 25 min · 4,2 km · 5:57 min/km',
    )
    expect(textoDoCardio(cardio('escada', 15))).toBe('Escada · 15 min')
    expect(textosDoCardio({ cardioMin: 20 })).toEqual(['Cardio · 20 min'])
    expect(textosDoCardio({})).toEqual([])
  })

  it('avisa a distância impossível', () => {
    expect(distanciaEstranha(cardio('corrida', 25, 42))).toBe(true)
    expect(distanciaEstranha(cardio('corrida', 25, 4.2))).toBe(false)
    expect(distanciaEstranha(cardio('bike', 30, 41))).toBe(true)
    expect(distanciaEstranha(cardio('remo', 10, 40))).toBe(false)
  })

  it('só cardio é diferente da presença marcada', () => {
    const s = { tipo: 'checkin', treinoId: null, nomeTreino: 'Cardio' } as const
    expect(soCardio(s)).toBe(true)
    expect(soCardio({ ...s, nomeTreino: 'Treino livre' })).toBe(false)
    expect(soCardio({ ...s, treinoId: 't' })).toBe(false)
    expect(soCardio({ ...s, tipo: 'completa' })).toBe(false)
  })

  it('recorde por tipo: o primeiro e o igual não contam, o maior conta', () => {
    const dias = (...lista: Cardio[]) =>
      cardioPorTipo(
        lista.map((c, i) => ({
          data: `2026-12-0${i + 1}`,
          inicio: null,
          status: 'concluida' as const,
          cardios: [c],
        })),
      )[0]
    expect(dias(cardio('corrida', 30, 5)).distancia).toEqual({ valor: 5, recorde: false })
    expect(dias(cardio('corrida', 30, 5), cardio('corrida', 30, 5)).distancia?.recorde).toBe(false)
    const melhorou = dias(
      cardio('corrida', 30, 5),
      cardio('corrida', 33, 6),
      cardio('corrida', 2, 0.9),
    )
    expect(melhorou.distancia).toEqual({ valor: 6, recorde: true })
    expect(melhorou.tempo).toEqual({ valor: 33, recorde: true })
    expect(melhorou.ritmo).toEqual({ valor: 330, recorde: true })
    expect(dias(cardio('bike', 30, 10), cardio('bike', 30, 12)).ritmo?.valor).toBe(24)
    expect(dias(cardio('escada', 30)).distancia).toBeNull()
  })

  it('minutos por semana, com o cardio antigo junto', () => {
    const semanas = cardioPorSemana(
      [
        { data: '2026-12-14', status: 'concluida', cardioMin: 20 },
        { data: '2026-12-16', status: 'concluida', cardioMin: 10 },
        { data: '2026-12-13', status: 'concluida', cardioMin: 15 },
      ],
      '2026-12-16',
      12,
    )
    expect(semanas).toHaveLength(12)
    expect(semanas.slice(-2)).toEqual([
      { inicio: '2026-12-07', minutos: 15 },
      { inicio: '2026-12-14', minutos: 30 },
    ])
  })

  it('o detalhe do cardio não muda as moedas', () => {
    const base: Sessao = {
      id: 's',
      data: '2026-12-01',
      treinoId: null,
      nomeTreino: 'Treino A',
      tipo: 'completa',
      status: 'concluida',
      inicio: null,
      fim: null,
      sensacao: null,
      notas: null,
      cardioMin: 30,
    }
    const novo = { ...base, ...comCardios([cardio('esteira', 20, 3), cardio('bike', 10)]) }
    expect(moedasDaSessao([novo], 3, 's')).toEqual(moedasDaSessao([base], 3, 's'))
  })
})
