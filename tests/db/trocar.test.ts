import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import { desfazerTroca, trocarExercicio } from '@/db/repositorios'
import type { ExercicioPlano, Serie } from '@/tipos'

const SESSAO = 'sessao-hoje'

function plano(): ExercicioPlano {
  return {
    id: 'plano-supino',
    treinoId: 'treino-a',
    ordem: 0,
    nome: 'Supino reto com barra',
    chave: 'supino reto com barra',
    grupo: 'peito',
    series: 4,
    repsMin: 8,
    repsMax: 10,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: null,
    incrementoKg: 2.5,
    observacao: null,
  }
}

function serie(sessaoId: string, ordem: number, extra: Partial<Serie> = {}): Serie {
  return {
    id: novoId(),
    sessaoId,
    exercicioId: 'plano-supino',
    nomeExercicio: 'Supino reto com barra',
    chave: 'supino reto com barra',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem,
    cargaKg: 40,
    reps: 10,
    feita: false,
    feitaEm: null,
    ...extra,
  }
}

async function montar() {
  await db.exercicios.add(plano())
  await db.sessoes.add({
    id: 'sessao-antiga',
    data: '2026-12-01',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: null,
    fim: null,
    sensacao: null,
    notas: null,
  })
  await db.series.add(
    serie('sessao-antiga', 0, {
      nomeExercicio: 'Supino reto com halteres',
      chave: 'supino reto com halteres',
      exercicioId: null,
      cargaKg: 30,
      reps: 10,
      feita: true,
      feitaEm: '2026-12-01T10:00:00.000Z',
    }),
  )
  await db.sessoes.add({
    id: SESSAO,
    data: '2026-12-11',
    treinoId: 'treino-a',
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'em_andamento',
    inicio: '2026-12-11T10:00:00.000Z',
    fim: null,
    sensacao: null,
    notas: null,
  })
  const feita = { feita: true, feitaEm: '2026-12-11T10:05:00.000Z' }
  await db.series.bulkAdd([
    serie(SESSAO, 0, feita),
    serie(SESSAO, 1, feita),
    serie(SESSAO, 2),
    serie(SESSAO, 3),
  ])
}

async function seriesDeHoje() {
  return (await db.series.where('sessaoId').equals(SESSAO).toArray()).sort(
    (a, b) => a.ordem - b.ordem,
  )
}

beforeEach(async () => {
  await apagarTudo()
  await montar()
})

describe('trocar exercício', () => {
  it('com 2 de 4 séries feitas troca só as 2 restantes', async () => {
    await trocarExercicio(SESSAO, 0, 'Supino reto com halteres')
    const [a, b, c, d] = await seriesDeHoje()
    expect([a.chave, b.chave]).toEqual(['supino reto com barra', 'supino reto com barra'])
    expect(a.trocadoDe ?? null).toBeNull()
    for (const s of [c, d]) {
      expect(s.chave).toBe('supino reto com halteres')
      expect(s.trocadoDe).toBe('supino reto com barra')
      expect(s.cargaKg).toBe(30)
    }
    expect((await db.exercicios.get('plano-supino'))?.nome).toBe('Supino reto com barra')
  })

  it('sem histórico do exercício novo a carga fica vazia', async () => {
    await trocarExercicio(SESSAO, 0, 'Supino máquina')
    const [, , c] = await seriesDeHoje()
    expect(c.cargaKg).toBeNull()
  })

  it('"Trocar também na ficha" muda o plano e não mexe no histórico antigo', async () => {
    await trocarExercicio(SESSAO, 0, 'Supino máquina', true)
    const p = await db.exercicios.get('plano-supino')
    expect(p).toMatchObject({ nome: 'Supino máquina', chave: 'supino maquina', grupo: 'peito' })
    const antiga = await db.series.where('sessaoId').equals('sessao-antiga').first()
    expect(antiga?.chave).toBe('supino reto com halteres')
  })

  it('desfazer deixa tudo como antes', async () => {
    const antes = await seriesDeHoje()
    const troca = await trocarExercicio(SESSAO, 0, 'Supino máquina', true)
    await desfazerTroca(troca)
    const depois = await seriesDeHoje()
    const semData = (l: Serie[]) =>
      l.map((s) => {
        const copia: Partial<Serie> = { ...s }
        delete copia.atualizadoEm
        return copia
      })
    expect(semData(depois)).toEqual(semData(antes))
    expect((await db.exercicios.get('plano-supino'))?.nome).toBe('Supino reto com barra')
  })
})
