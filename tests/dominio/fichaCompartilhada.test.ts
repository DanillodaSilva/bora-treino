import { describe, expect, it } from 'vitest'
import { BYTES_MAX, lerFichaCompartilhada, prepararFicha } from '@/dominio/fichaCompartilhada'
import {
  exercicioVazio,
  fichaDoRascunho,
  type RascunhoExercicio,
  rascunhoVazio,
} from '@/importacao/tipos'

const ex = (nome: string, resto: Partial<RascunhoExercicio> = {}) => ({
  ...exercicioVazio(nome),
  cargaInicialKg: 87.5,
  incrementoKg: 1.25,
  observacao: 'segredo do exercício',
  ...resto,
})

function completa() {
  const r = rascunhoVazio('2026-12-07')
  r.nome = 'Ficha da Ana'
  r.observacoes = 'segredo da ficha'
  r.treinos = [
    {
      id: 'id-do-treino',
      nome: 'Peito',
      dias: [1, 4],
      exercicios: [
        ex('Supino reto com barra', { conjunto: 'id-do-par' }),
        ex('Remada inventada', { grupo: 'costas', conjunto: 'id-do-par' }),
        ex('Prancha', { tipo: 'tempo', segMin: 30, segMax: 45 }),
        ex('Flexão de braço', { repsMin: null, repsMax: null, repsTexto: 'até a falha' }),
      ],
    },
  ]
  const { ficha, treinos, exercicios } = fichaDoRascunho(r, null, 'manual')
  return { ficha, treinos, exercicios: { [treinos[0].id]: exercicios } }
}

const base = () => prepararFicha(completa(), 'Minha ficha')!
const com = (mudanca: (f: Record<string, unknown> & ReturnType<typeof base>) => void) => {
  const f = structuredClone(base()) as Record<string, unknown> & ReturnType<typeof base>
  mudanca(f)
  return lerFichaCompartilhada(f)
}

describe('ficha que sai do aparelho', () => {
  it('não leva carga, observação, id nem o nome original', () => {
    const texto = JSON.stringify(base())
    for (const proibido of [
      '87.5',
      '1.25',
      'segredo',
      'Ana',
      'id-do',
      'carga',
      'incremento',
      'observac',
      'chave',
      'inicio',
      'criada',
    ])
      expect(texto).not.toContain(proibido)
  })

  it('leva só os campos combinados', () => {
    const f = base()
    expect(Object.keys(f).sort()).toEqual(['nome', 'treinos', 'v'])
    expect(Object.keys(f.treinos[0]).sort()).toEqual(['dias', 'exercicios', 'nome'])
    expect(Object.keys(f.treinos[0].exercicios[0]).sort()).toEqual([
      'conjunto',
      'descansoSeg',
      'grupo',
      'nome',
      'repsMax',
      'repsMin',
      'repsTexto',
      'segMax',
      'segMin',
      'series',
      'tipo',
    ])
    expect(f.treinos[0].exercicios.map((e) => [e.nome, e.grupo, e.tipo, e.conjunto])).toEqual([
      ['Supino reto com barra', 'peito', 'reps', 0],
      ['Remada inventada', 'costas', 'reps', 0],
      ['Prancha', 'abdomen', 'tempo', null],
      ['Flexão de braço', 'peito', 'reps', null],
    ])
    expect(f.treinos[0].exercicios[2]).toMatchObject({ segMin: 30, segMax: 45, repsMin: null })
    expect(f.treinos[0].exercicios[3].repsTexto).toBe('até a falha')
  })
})

describe('ficha que chega de fora', () => {
  it('volta igual e descarta o que não conhece', () => {
    expect(lerFichaCompartilhada(base())).toEqual(base())
    const suja = com((f) => {
      f.email = 'x@y.z'
      Object.assign(f.treinos[0], { id: 'forjado' })
      Object.assign(f.treinos[0].exercicios[0], { id: 'forjado', cargaInicialKg: 999 })
    })
    expect(suja).toEqual(base())
  })

  it('tira quebra de linha e letra invisível dos nomes', () => {
    const f = com((x) => {
      x.nome = ' Treino\n\u202eABC\u0000 '
      x.treinos[0].nome = '\u202e\u200b'
    })
    expect(f).toBeNull()
    expect(com((x) => (x.nome = ' Treino\n\u202eABC\u0000 '))?.nome).toBe('Treino ABC')
  })

  it('grupo desconhecido vira o grupo do nome', () => {
    const f = com((x) => Object.assign(x.treinos[0].exercicios[0], { grupo: 'asa' }))
    expect(f?.treinos[0].exercicios[0].grupo).toBe('peito')
  })

  it('recusa o que passa dos limites ou tem tipo errado', () => {
    const recusadas = [
      com((f) => (f.treinos = Array.from({ length: 7 }, () => f.treinos[0]))),
      com((f) => (f.treinos = [])),
      com((f) => (f.nome = 'a'.repeat(61))),
      com((f) => (f.nome = '   ')),
      com((f) => (f.treinos[0].nome = 'a'.repeat(61))),
      com((f) => (f.treinos[0].exercicios[0].nome = 'a'.repeat(61))),
      com((f) => (f.treinos[0].exercicios = Array(31).fill(f.treinos[0].exercicios[0]))),
      com((f) => Object.assign(f.treinos[0].exercicios[0], { series: '3' })),
      com((f) => Object.assign(f.treinos[0].exercicios[0], { series: 11 })),
      com((f) => Object.assign(f.treinos[0].exercicios[0], { repsMin: 20, repsMax: 5 })),
      com((f) => Object.assign(f.treinos[0], { dias: [8] })),
      com((f) => Object.assign(f, { v: 2 })),
      com((f) => Object.assign(f, { lixo: 'x'.repeat(BYTES_MAX) })),
      lerFichaCompartilhada(null),
      lerFichaCompartilhada(undefined),
      lerFichaCompartilhada('ficha'),
    ]
    expect(recusadas.filter((r) => r !== null)).toEqual([])
  })
})
