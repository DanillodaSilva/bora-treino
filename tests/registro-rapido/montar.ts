import { db } from '@/db/banco'
import { diaSemana } from '@/dominio/datas'
import { grupoAutomatico } from '@/dominio/grupos'
import { normalizarNome } from '@/dominio/formatos'
import type { ExercicioPlano, Ficha, Serie, Sessao, Treino } from '@/tipos'
import fixture from '../fixtures/registro-rapido-retrato.json'

export const HOJE = '2026-12-07'
export const AGORA = new Date('2026-12-07T18:40:00-03:00')
export const SESSAO_ID = fixture.sessao.id
export const TREINO_A = fixture.treino.id
export { fixture }

const PLANO_A: [string, number, number, number][] = [
  ['Supino reto com barra', 4, 60, 10],
  ['Supino inclinado com halteres', 3, 16, 12],
  ['Desenvolvimento com halteres', 3, 12, 12],
  ['Elevação lateral', 3, 6, 15],
  ['Tríceps na corda', 3, 20, 12],
]

const PLANO_B: [string, number, number][] = [
  ['Puxada frontal', 45, 10],
  ['Remada baixa', 40, 12],
  ['Remada unilateral com halter', 18, 10],
  ['Rosca direta com barra', 20, 12],
  ['Rosca martelo', 10, 12],
]

const PLANO_C: [string, number, number][] = [
  ['Agachamento livre', 40, 10],
  ['Leg press 45°', 120, 12],
  ['Cadeira extensora', 35, 15],
  ['Mesa flexora', 30, 12],
  ['Panturrilha em pé', 40, 15],
]

function plano(
  id: string,
  treinoId: string,
  ordem: number,
  nome: string,
  series: number,
  carga: number,
  reps: number,
): ExercicioPlano {
  return {
    id,
    treinoId,
    ordem,
    nome,
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    series,
    repsMin: null,
    repsMax: reps,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: carga,
    incrementoKg: 2.5,
    observacao: null,
  }
}

export function serie(
  sessaoId: string,
  ex: ExercicioPlano,
  idx: number,
  ordem: number,
  extra: Partial<Serie> = {},
): Serie {
  return {
    id: `${sessaoId}-${idx}-${ordem}`,
    sessaoId,
    exercicioId: ex.id,
    nomeExercicio: ex.nome,
    chave: ex.chave,
    grupo: ex.grupo,
    ordemExercicio: idx,
    ordem,
    cargaKg: ex.cargaInicialKg,
    reps: ex.repsMax,
    feita: false,
    feitaEm: null,
    ...extra,
  }
}

export interface Banco {
  treinos: Treino[]
  exercicios: ExercicioPlano[]
  planoA: ExercicioPlano[]
}

export async function montarFicha(): Promise<Banco> {
  const ficha: Ficha = {
    id: 'f1000000-0000-4000-8000-000000000001',
    nome: 'Ficha de exemplo',
    inicio: '2026-11-23',
    ativa: true,
    origem: 'exemplo',
    observacoes: null,
    criadaEm: '2026-11-23T10:00:00.000Z',
  }
  const dia = diaSemana(HOJE)
  const outroDia = ((dia % 7) + 1) as Treino['dias'][number]
  const treinos: Treino[] = [
    {
      id: TREINO_A,
      fichaId: ficha.id,
      letra: 'A',
      nome: fixture.treino.nome,
      dias: [dia],
      ordem: 0,
    },
    {
      id: '7a000000-0000-4000-8000-00000000000b',
      fichaId: ficha.id,
      letra: 'B',
      nome: 'Costas e bíceps',
      dias: [outroDia],
      ordem: 1,
    },
    {
      id: '7a000000-0000-4000-8000-00000000000c',
      fichaId: ficha.id,
      letra: 'C',
      nome: 'Pernas',
      dias: [],
      ordem: 2,
    },
  ]
  const planoA = PLANO_A.map(([nome, s, c, r], i) =>
    plano(`e0a00000-0000-4000-8000-00000000000${i + 1}`, TREINO_A, i, nome, s, c, r),
  )
  const planoB = PLANO_B.map(([nome, c, r], i) =>
    plano(`e0b00000-0000-4000-8000-00000000000${i + 1}`, treinos[1].id, i, nome, 3, c, r),
  )
  const planoC = PLANO_C.map(([nome, c, r], i) =>
    plano(`e0c00000-0000-4000-8000-00000000000${i + 1}`, treinos[2].id, i, nome, 3, c, r),
  )
  const exercicios = [...planoA, ...planoB, ...planoC]
  await db.fichas.add(ficha)
  await db.treinos.bulkAdd(treinos)
  await db.exercicios.bulkAdd(exercicios)

  const anterior: Sessao = {
    id: '5e550000-0000-4000-8000-000000000000',
    data: '2026-11-30',
    treinoId: TREINO_A,
    nomeTreino: fixture.treino.nome,
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-11-30T21:00:00.000Z',
    fim: '2026-11-30T22:00:00.000Z',
    sensacao: 4,
    notas: null,
  }
  await db.sessoes.add(anterior)
  await db.series.bulkAdd(
    [0, 1, 2, 3].map((o) =>
      serie(anterior.id, planoA[0], 0, o, {
        cargaKg: 57.5,
        reps: 10,
        feita: true,
        feitaEm: anterior.inicio,
      }),
    ),
  )
  return { treinos, exercicios, planoA }
}

export async function montarSessaoDoFixture(banco: Banco): Promise<Sessao> {
  const sessao: Sessao = {
    id: SESSAO_ID,
    data: HOJE,
    treinoId: TREINO_A,
    nomeTreino: fixture.sessao.nomeTreino,
    tipo: 'completa',
    status: 'em_andamento',
    inicio: '2026-12-07T21:00:00.000Z',
    fim: null,
    sensacao: null,
    notas: null,
  }
  await db.sessoes.add(sessao)
  const linhas: Serie[] = []
  banco.planoA.forEach((ex, idx) => {
    for (let o = 0; o < ex.series; o++) {
      const feita = idx === 0 || (idx === 1 && o === 0)
      linhas.push(
        serie(SESSAO_ID, ex, idx, o, {
          cargaKg: idx === 0 ? 60 : ex.cargaInicialKg,
          feita,
          feitaEm: feita ? '2026-12-07T21:10:00.000Z' : null,
        }),
      )
    }
  })
  await db.series.bulkAdd(linhas)
  return sessao
}
