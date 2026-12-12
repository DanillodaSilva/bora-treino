import { describe, expect, it } from 'vitest'
import { duracaoEstimadaSeg } from '@/dominio/plano'
import { encurtarTreino, pontosNaPressa, type ExercicioPressa } from '@/dominio/pressa'

const ex = (
  nome: string,
  grupo: ExercicioPressa['grupo'],
  series: number,
  descansoSeg: number,
  conjunto: string | null = null,
): ExercicioPressa => ({ nome, grupo, series, descansoSeg, conjunto })

const PERNAS = [
  ex('Agachamento livre', 'quadriceps', 4, 120),
  ex('Leg press', 'quadriceps', 4, 90),
  ex('Cadeira extensora', 'quadriceps', 3, 60),
  ex('Mesa flexora', 'posterior', 3, 60),
  ex('Panturrilha em pé', 'panturrilha', 4, 45),
]
const COMPOSTOS = Array.from({ length: 6 }, () => ex('Supino reto com barra', 'peito', 4, 120))
const meta = { min: 10 }

describe('duracaoEstimadaSeg', () => {
  it('o bi-set descansa uma vez por rodada', () => {
    const biset = [ex('A', 'peito', 3, 90, 'x'), ex('B', 'costas', 3, 90, 'x')]
    expect(duracaoEstimadaSeg(biset)).toBe(570)
  })

  it('a série por tempo usa o alvo mais o preparo', () => {
    const prancha = { series: 3, descansoSeg: 30, tipo: 'tempo' as const, segMax: 45 }
    expect(duracaoEstimadaSeg([prancha])).toBe(3 * 55 + 60 + 60)
  })
})

describe('encurtarTreino', () => {
  it.each([
    [20, [2, 2, 2, 2, 2], 1125],
    [30, [4, 3, 3, 2, 3], 1785],
    [45, [4, 4, 3, 3, 4], 2115],
  ])('Pernas em %i minutos', (minutos, series, segundos) => {
    expect(encurtarTreino(PERNAS, minutos, {}, meta)).toEqual({ series, segundos, cabe: true })
  })

  it.each([
    [20, [2, 2, 2, 2, 0, 0], 1080],
    [30, [3, 2, 2, 2, 2, 2], 1785],
  ])('seis compostos em %i minutos', (minutos, series, segundos) => {
    expect(encurtarTreino(COMPOSTOS, minutos, {}, meta)).toEqual({ series, segundos, cabe: true })
  })

  it('um exercício só reduz até duas séries e não sai', () => {
    const r = encurtarTreino([ex('Leg press', 'quadriceps', 10, 600)], 20, {}, meta)
    expect(r.series[0]).toBeGreaterThanOrEqual(2)
  })

  it('avisa quando nem o mínimo cabe', () => {
    const longo = [ex('Leg press', 'quadriceps', 5, 600), ex('Supino máquina', 'peito', 5, 600)]
    const r = encurtarTreino(longo, 20, {}, meta)
    expect(r).toEqual({ series: [2, 2], segundos: 1500, cabe: false })
  })

  it('o bi-set perde a rodada inteira ou sai inteiro', () => {
    const treino = [
      ex('Supino reto com barra', 'peito', 4, 120),
      ex('Remada curvada com barra', 'costas', 4, 120),
      ex('Rosca direta', 'biceps', 4, 120, 'x'),
      ex('Tríceps corda', 'triceps', 4, 120, 'x'),
    ]
    for (const minutos of [12, 16, 20, 25]) {
      const { series } = encurtarTreino(treino, minutos, {}, meta)
      expect(series[2]).toBe(series[3])
    }
    expect(encurtarTreino(treino, 12, {}, meta).series).toEqual([3, 2, 0, 0])
  })

  it('músculo que já bateu a meta perde pontos, e grupo sem meta não ganha', () => {
    const rosca = { nome: 'Rosca direta', grupo: 'biceps' as const }
    expect(pontosNaPressa(rosca, 0, {}, meta)).toBe(50)
    expect(pontosNaPressa(rosca, 2, { biceps: 8 }, meta)).toBe(8)
    expect(pontosNaPressa({ nome: 'Alongamento', grupo: 'outro' }, 0, {}, meta)).toBe(0)
  })
})
