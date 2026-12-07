import { describe, expect, it } from 'vitest'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import {
  esquemaExercicio,
  esquemaRascunho,
  exercicioVazio,
  fichaDoRascunho,
  montarFicha,
  rascunhoDeFicha,
  rascunhoVazio,
  renomeiaHistorico,
  treinoVazio,
} from '@/importacao/tipos'
import type { ExercicioPlano } from '@/tipos'

function completaDoExemplo() {
  const { ficha, treinos, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', '2026-11-23')
  const porTreino: Record<string, ExercicioPlano[]> = {}
  for (const t of treinos) porTreino[t.id] = exercicios.filter((e) => e.treinoId === t.id)
  return { ficha, treinos, exercicios: porTreino }
}

describe('rascunho da ficha', () => {
  it('ida e volta preserva ids, chaves e campos', () => {
    const completa = completaDoExemplo()
    const volta = fichaDoRascunho(rascunhoDeFicha(completa), completa.ficha, 'manual')
    expect(volta.ficha.id).toBe(completa.ficha.id)
    expect(volta.ficha.origem).toBe('exemplo')
    expect(volta.treinos.map((t) => [t.id, t.letra, t.dias])).toEqual(
      completa.treinos.map((t) => [t.id, t.letra, t.dias]),
    )
    const original = Object.values(completa.exercicios).flat()
    expect(volta.exercicios).toHaveLength(original.length)
    expect(volta.exercicios[0]).toEqual(original[0])
  })

  it('ignora treino sem exercício e refaz as letras pela ordem', () => {
    const r = rascunhoVazio('2026-12-07')
    r.treinos = [treinoVazio(0), treinoVazio(1)]
    r.treinos[1].exercicios = [{ ...exercicioVazio('Rosca martelo'), repsTexto: 'sobra' }]
    const { treinos, exercicios } = fichaDoRascunho(r, null, 'manual')
    expect(treinos).toHaveLength(1)
    expect(treinos[0].letra).toBe('A')
    expect(exercicios[0]).toMatchObject({
      chave: 'rosca martelo',
      grupo: 'biceps',
      repsTexto: null,
    })
  })

  it('ordena e remove dias repetidos', () => {
    const r = rascunhoVazio('2026-12-07')
    r.treinos[0].dias = [5, 1, 5, 3]
    r.treinos[0].exercicios = [exercicioVazio('Agachamento livre')]
    expect(fichaDoRascunho(r, null, 'manual').treinos[0].dias).toEqual([1, 3, 5])
  })
})

describe('validação do rascunho', () => {
  it('recusa ficha sem exercício', () => {
    const r = esquemaRascunho.safeParse(rascunhoVazio('2026-12-07'))
    expect(r.success).toBe(false)
  })
  it('aceita ficha com um exercício', () => {
    const r = rascunhoVazio('2026-12-07')
    r.treinos[0].exercicios = [exercicioVazio('Supino reto')]
    expect(esquemaRascunho.safeParse(r).success).toBe(true)
  })
  it('recusa reps mínimas acima das máximas e séries fora de 1–10', () => {
    expect(
      esquemaExercicio.safeParse({ ...exercicioVazio('X'), repsMin: 12, repsMax: 8 }).success,
    ).toBe(false)
    expect(esquemaExercicio.safeParse({ ...exercicioVazio('X'), series: 11 }).success).toBe(false)
  })
})

describe('renomeiaHistorico', () => {
  it('avisa só quando a chave muda', () => {
    const e = { ...exercicioVazio('Supino reto'), chaveOriginal: 'supino reto' }
    expect(renomeiaHistorico(e, 'Supino Reto.')).toBe(false)
    expect(renomeiaHistorico(e, 'Supino inclinado')).toBe(true)
    expect(renomeiaHistorico(exercicioVazio('Novo'), 'Outro')).toBe(false)
  })
})
