import Dexie from 'dexie'
import { afterEach, describe, expect, it } from 'vitest'
import { db } from '@/db/banco'
import type { Serie, Sessao } from '@/tipos'

const sessao: Sessao = {
  id: 'sessao-antiga',
  data: '2026-11-30',
  treinoId: null,
  nomeTreino: 'Treino A',
  tipo: 'completa',
  status: 'concluida',
  inicio: '2026-11-30T18:00:00-03:00',
  fim: '2026-11-30T19:00:00-03:00',
  sensacao: 4,
  notas: null,
}

const serie: Serie = {
  id: 'serie-antiga',
  sessaoId: sessao.id,
  exercicioId: null,
  nomeExercicio: 'Supino reto com barra',
  chave: 'supino reto com barra',
  grupo: 'peito',
  ordemExercicio: 0,
  ordem: 0,
  cargaKg: 57.5,
  reps: 10,
  feita: true,
  feitaEm: '2026-11-30T18:10:00-03:00',
}

afterEach(async () => {
  await db.open()
})

describe('migração do Dexie a partir da versão 2', () => {
  it('mantém os dados da versão 2, cria o índice origemId e refaz o cache', async () => {
    db.close()
    await Dexie.delete('bora-db')
    const antigo = new Dexie('bora-db')
    antigo.version(1).stores({
      perfil: 'id',
      fichas: 'id, ativa',
      treinos: 'id, fichaId',
      exercicios: 'id, treinoId, chave',
      sessoes: 'id, data, status, treinoId',
      series: 'id, sessaoId, chave, [chave+sessaoId]',
      pesagens: 'id, data',
    })
    antigo.version(2).stores({ pacotes: 'sessaoId' })
    await antigo.open()
    await antigo.table('sessoes').put(sessao)
    await antigo.table('series').put(serie)
    await antigo.table('pacotes').put({ sessaoId: sessao.id, versao: 'v', series: '[]' })
    antigo.close()

    await db.open()
    expect(db.verno).toBe(5)
    expect(await db.sessoes.get(sessao.id)).toEqual({ ...sessao, atualizadoEm: expect.any(String) })
    expect(await db.series.get(serie.id)).toEqual({ ...serie, atualizadoEm: expect.any(String) })
    expect(await db.pacotes.count()).toBe(0)
    const indices = db.series.schema.indexes.map((i) => i.name)
    expect(indices).toContain('origemId')

    await db.series.put({ ...serie, id: 'serie-nova', origemId: 'entrada-1' })
    const achadas = await db.series.where('origemId').equals('entrada-1').toArray()
    expect(achadas.map((s) => s.id)).toEqual(['serie-nova'])
  })
})
