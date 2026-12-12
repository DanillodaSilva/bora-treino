import { noCatalogo } from '@/dominio/equivalentes'
import {
  diasSugeridos,
  distribuirDias,
  montarFichaPronta,
  sugerirFichas,
  type Preferencias,
} from '@/dominio/fichasProntas'
import { FICHAS_PRONTAS, TREINOS_PRONTOS } from '@/fichas/prontas'
import { lerSintaxe } from '@/importacao/parserSintaxe'
import { montarFicha } from '@/importacao/tipos'
import type { DiaSemana } from '@/tipos'

const ficha = (id: string) => FICHAS_PRONTAS.find((f) => f.id === id)!
const semana = (n: number) => [1, 2, 3, 4, 5, 6].slice(0, n) as DiaSemana[]
const pontos = (p: Preferencias) => sugerirFichas(p).map((s) => [s.ficha.id, s.pontos])

describe('fichas prontas', () => {
  it('são 10 fichas com 23 treinos, todos usados', () => {
    expect(FICHAS_PRONTAS).toHaveLength(10)
    const usados = new Set(FICHAS_PRONTAS.flatMap((f) => f.treinos))
    expect(usados.size).toBe(23)
    expect(Object.keys(TREINOS_PRONTOS).sort()).toEqual([...usados].sort())
  })

  it.each(Object.entries(TREINOS_PRONTOS))('%s é lida inteira e sem carga', (_, t) => {
    const leitura = lerSintaxe([`Treino A: ${t.nome}`, ...t.texto.split('\n')])
    const { exercicios } = leitura.fonte.treinos[0]
    expect(leitura.naoReconhecidas).toEqual([])
    expect(leitura.avisos).toEqual([])
    expect(exercicios).toHaveLength(t.texto.trim().split('\n').length)
    for (const e of exercicios) {
      expect(noCatalogo(e.nome), e.nome).not.toBeNull()
      expect(e.cargaKg).toBeNull()
      expect(e.series).toBeGreaterThan(0)
    }
  })

  it('BI1 tem 3 conjuntos de 2 exercícios', () => {
    const { exercicios } = montarFicha(
      montarFichaPronta(ficha('biset-3'), [1, 3, 5], 'intermediario'),
      'pronta',
      '2026-12-07',
    )
    const conjuntos = exercicios.slice(0, 6).map((e) => e.conjunto)
    expect(new Set(conjuntos).size).toBe(3)
    for (const c of conjuntos) expect(conjuntos.filter((x) => x === c)).toHaveLength(2)
  })
})

describe('escolha da ficha', () => {
  it('academia, 3 dias, hipertrofia, iniciante', () => {
    expect(
      pontos({
        local: 'academia',
        dias: semana(3),
        objetivo: 'hipertrofia',
        experiencia: 'iniciante',
      }),
    ).toEqual([
      ['corpo-todo-3', 120],
      ['abc-3', 110],
      ['corpo-todo-2', 100],
    ])
  })

  it('academia, 6 dias, hipertrofia, avançado', () => {
    expect(
      pontos({
        local: 'academia',
        dias: semana(6),
        objetivo: 'hipertrofia',
        experiencia: 'avancado',
      }),
    ).toEqual([
      ['abc-6', 120],
      ['abcde-5', 100],
      ['superior-inferior-4', 80],
    ])
  })

  it('iniciante nunca vê a ficha de força', () => {
    const ids = pontos({
      local: 'academia',
      dias: semana(3),
      objetivo: 'forca',
      experiencia: 'iniciante',
    }).map(([id]) => id)
    expect(ids).toHaveLength(3)
    expect(ids).not.toContain('forca-3')
  })

  it('casa, 4 dias, saúde, intermediário', () => {
    expect(
      pontos({
        local: 'casa',
        dias: semana(4),
        objetivo: 'saude',
        experiencia: 'intermediario',
      }),
    ).toEqual([
      ['casa-4', 120],
      ['casa-3', 100],
    ])
  })
})

describe('dias e séries', () => {
  it('3 treinos em 4 dias: A volta na sexta', () => {
    expect(distribuirDias(3, [5, 1, 4, 2])).toEqual([[1, 5], [2], [4]])
  })

  it('com menos dias que treinos, o último fica sem dia', () => {
    expect(distribuirDias(3, [1, 4])).toEqual([[1], [4], []])
  })

  it('sugere os dias pela meta, sempre de 2 a 6', () => {
    expect(diasSugeridos(3)).toEqual([1, 3, 5])
    expect(diasSugeridos(1)).toEqual([1, 4])
    expect(diasSugeridos(7)).toEqual([1, 2, 3, 4, 5, 6])
  })

  it('iniciante faz no máximo 3 séries', () => {
    const f = montarFichaPronta(ficha('abc-3'), [1, 3, 5], 'iniciante')
    expect(f.treinos.flatMap((t) => t.exercicios).every((e) => e.series! <= 3)).toBe(true)
  })

  it('avançado ganha 1 série nos 2 primeiros, até 5', () => {
    const f = montarFichaPronta(ficha('forca-3'), [1, 3, 5], 'avancado')
    const series = f.treinos.map((t) => t.exercicios.map((e) => e.series))
    expect(series[0]).toEqual([5, 5, 4, 3])
    expect(series[1]).toEqual([5, 5, 4, 3])
  })
})
