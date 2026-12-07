import { describe, expect, it } from 'vitest'
import {
  avisosDoRascunho,
  diasDeDescanso,
  rotuloOrigem,
  virarExercicio,
} from '@/importacao/revisao'
import { exercicioVazio, rascunhoVazio, treinoVazio, type RascunhoFicha } from '@/importacao/tipos'

function ficha(dias: number[][]): RascunhoFicha {
  return {
    ...rascunhoVazio('2026-12-01'),
    treinos: dias.map((d, i) => ({
      ...treinoVazio(i),
      dias: d as RascunhoFicha['treinos'][number]['dias'],
      exercicios: [exercicioVazio('Supino')],
    })),
  }
}

describe('revisão da importação', () => {
  it('rotula a origem', () => {
    expect(rotuloOrigem('modelo', false)).toBe('Lido do modelo — tudo certo')
    expect(rotuloOrigem('sintaxe', false)).toBe('Lido pela sintaxe')
    expect(rotuloOrigem('livre', false)).toBe('Leitura aproximada — confira tudo')
  })

  it('avisa treino sem dia e dia com dois treinos', () => {
    expect(avisosDoRascunho(ficha([[1, 4], [1], []]))).toEqual([
      'Treino C sem dia marcado',
      'Segunda tem 2 treinos (A e B)',
    ])
  })

  it('lista os dias de descanso sem contar como aviso', () => {
    expect(diasDeDescanso(ficha([[1, 4], [1], []]))).toBe('Descanso: ter, qua, sex, sáb e dom')
    expect(
      diasDeDescanso(
        ficha([
          [1, 3, 5, 7],
          [2, 4, 6],
        ]),
      ),
    ).toBeNull()
    expect(diasDeDescanso(ficha([[], []]))).toBeNull()
  })

  it('não avisa quando a semana está toda coberta', () => {
    expect(
      avisosDoRascunho(
        ficha([
          [1, 3, 5, 7],
          [2, 4, 6],
        ]),
      ),
    ).toEqual([])
  })

  it('vira exercício no último treino, ou cria o Treino A', () => {
    const r = virarExercicio(ficha([[1], [2]]), '  Abdominal   prancha ')
    expect(r.treinos[1].exercicios.at(-1)).toMatchObject({
      nome: 'Abdominal prancha',
      confianca: 'baixa',
    })
    const vazio = virarExercicio({ ...rascunhoVazio('2026-12-01'), treinos: [] }, 'Prancha')
    expect(vazio.treinos).toHaveLength(1)
    expect(vazio.treinos[0].exercicios[0].nome).toBe('Prancha')
  })
})
