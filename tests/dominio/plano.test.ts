import { diasPlanejados, duracaoEstimadaMin, treinoDoDia, treinosDoDia } from '@/dominio/plano'
import type { DiaSemana } from '@/tipos'

const ficha = [
  { letra: 'A', dias: [1, 4] as DiaSemana[], ordem: 0 },
  { letra: 'B', dias: [2, 5] as DiaSemana[], ordem: 1 },
  { letra: 'C', dias: [3, 6] as DiaSemana[], ordem: 2 },
]

describe('treinoDoDia', () => {
  it('quarta é o treino C', () => {
    expect(treinoDoDia(ficha, 3)?.letra).toBe('C')
  })
  it('segunda é o treino A', () => {
    expect(treinoDoDia(ficha, 1)?.letra).toBe('A')
  })
  it('domingo não tem treino', () => {
    expect(treinoDoDia(ficha, 7)).toBeNull()
  })
})

describe('treinosDoDia', () => {
  it('ordena pelo campo ordem', () => {
    const lista = [
      { letra: 'X', dias: [1] as DiaSemana[], ordem: 5 },
      { letra: 'Y', dias: [1] as DiaSemana[], ordem: 2 },
    ]
    expect(treinosDoDia(lista, 1).map((t) => t.letra)).toEqual(['Y', 'X'])
  })
})

describe('diasPlanejados', () => {
  it('junta os dias de todos os treinos', () => {
    expect([...diasPlanejados(ficha)].sort()).toEqual([1, 2, 3, 4, 5, 6])
  })
})

describe('duracaoEstimadaMin', () => {
  it('5 exercícios de 4 séries com 90 s de descanso dão 45 min', () => {
    const exercicios = Array.from({ length: 5 }, () => ({ series: 4, descansoSeg: 90 }))
    expect(duracaoEstimadaMin(exercicios)).toBe(45)
  })
  it('descanso nulo usa 90 s', () => {
    const exercicios = Array.from({ length: 5 }, () => ({ series: 4, descansoSeg: null }))
    expect(duracaoEstimadaMin(exercicios)).toBe(45)
  })
  it('sem exercícios dá zero', () => {
    expect(duracaoEstimadaMin([])).toBe(0)
  })
})
