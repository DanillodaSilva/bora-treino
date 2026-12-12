import Dexie from 'dexie'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo, importarBackup, exportarBackup } from '@/db/backup'
import { BancoBora, db, novoId } from '@/db/banco'
import { transacaoSemMarcas } from '@/db/marcarAlteracoes'
import { cancelarSessao } from '@/db/repositorios'
import type { Serie, Sessao } from '@/tipos'

function sessao(id = novoId()): Sessao {
  return {
    id,
    data: '2026-12-10',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'em_andamento',
    inicio: '2026-12-10T10:00:00.000Z',
    fim: null,
    sensacao: null,
    notas: null,
  }
}

function serie(sessaoId: string, ordem: number): Serie {
  return {
    id: novoId(),
    sessaoId,
    exercicioId: null,
    nomeExercicio: 'Supino reto',
    chave: 'supino reto',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem,
    cargaKg: 40,
    reps: 10,
    feita: false,
    feitaEm: null,
  }
}

beforeEach(async () => {
  await apagarTudo()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('migração a partir da versão 3', () => {
  it('preenche atualizadoEm sem perder nada e cria exclusoes e sync vazias', async () => {
    const nome = `migra-${novoId()}`
    const antigo = new Dexie(nome)
    antigo.version(3).stores({
      perfil: 'id',
      fichas: 'id, ativa',
      treinos: 'id, fichaId',
      exercicios: 'id, treinoId, chave',
      sessoes: 'id, data, status, treinoId',
      series: 'id, sessaoId, chave, [chave+sessaoId], origemId',
      pesagens: 'id, data',
      pacotes: 'sessaoId',
    })
    const s = sessao()
    await antigo.table('sessoes').add(s)
    await antigo.table('series').bulkAdd([serie(s.id, 0), serie(s.id, 1)])
    await antigo.table('pesagens').add({ id: 'p1', data: '2026-12-01', pesoKg: 80 })
    antigo.close()

    const novo = new BancoBora(nome)
    await novo.open()
    expect(novo.verno).toBe(5)
    const series = await novo.series.toArray()
    expect(series).toHaveLength(2)
    expect(series.every((x) => typeof x.atualizadoEm === 'string')).toBe(true)
    expect((await novo.sessoes.get(s.id))?.nomeTreino).toBe('Treino A')
    expect((await novo.pesagens.get('p1'))?.atualizadoEm).toBeTypeOf('string')
    expect(await novo.exclusoes.count()).toBe(0)
    expect(await novo.sync.count()).toBe(0)
    novo.close()
  })
})

describe('marcarAlteracoes', () => {
  it('carimba atualizadoEm em add, put e update', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-10T10:00:00.000Z'))
    const s = sessao()
    const linha = serie(s.id, 0)
    await db.series.add(linha)
    expect((await db.series.get(linha.id))?.atualizadoEm).toBe('2026-12-10T10:00:00.000Z')
    vi.setSystemTime(new Date('2026-12-10T10:05:00.000Z'))
    await db.series.update(linha.id, { reps: 12 })
    const atual = await db.series.get(linha.id)
    expect(atual?.reps).toBe(12)
    expect(atual?.atualizadoEm).toBe('2026-12-10T10:05:00.000Z')
    vi.setSystemTime(new Date('2026-12-10T10:07:00.000Z'))
    await db.series.where('sessaoId').equals(s.id).modify({ feita: true })
    expect((await db.series.get(linha.id))?.atualizadoEm).toBe('2026-12-10T10:07:00.000Z')
  })

  it('cancelar um treino com 12 séries grava 13 exclusões', async () => {
    const s = sessao()
    await db.sessoes.add(s)
    await db.series.bulkAdd(Array.from({ length: 12 }, (_, i) => serie(s.id, i)))
    expect(await cancelarSessao(s.id)).toBe(true)
    const exclusoes = await db.exclusoes.toArray()
    expect(exclusoes).toHaveLength(13)
    expect(exclusoes.filter((e) => e.tabela === 'series')).toHaveLength(12)
    expect(exclusoes.find((e) => e.id === s.id)?.tabela).toBe('sessoes')
  })

  it('não marca gravações de uma transação sem marcas', async () => {
    const s = sessao()
    await db.transaction('rw', db.sessoes, db.series, async (tx) => {
      transacaoSemMarcas(tx)
      await db.sessoes.put({ ...s, atualizadoEm: '2026-01-01T00:00:00.000Z' })
      await db.series.add(serie(s.id, 0))
    })
    expect((await db.sessoes.get(s.id))?.atualizadoEm).toBe('2026-01-01T00:00:00.000Z')
    expect((await db.series.toArray())[0]?.atualizadoEm).toBeUndefined()
    await db.transaction('rw', db.sessoes, async (tx) => {
      transacaoSemMarcas(tx)
      await db.sessoes.delete(s.id)
    })
    expect(await db.exclusoes.count()).toBe(0)
  })

  it('regravar uma linha apagada tira a exclusão dela', async () => {
    const s = sessao()
    await db.sessoes.add(s)
    await db.sessoes.delete(s.id)
    expect(await db.exclusoes.count()).toBe(1)
    await db.sessoes.add(s)
    expect(await db.exclusoes.count()).toBe(0)
  })

  it('importar um backup só deixa exclusões do que sumiu e preserva o sync', async () => {
    const fica = sessao()
    const some = sessao()
    await db.sessoes.bulkAdd([fica, some])
    await db.sync.put({
      chave: 'estado',
      uid: 'u1',
      ultimoEnvio: null,
      ultimoRecebimento: null,
      pendentes: 0,
      ultimoErro: null,
    })
    const backup = await exportarBackup()
    await importarBackup({ ...backup, sessoes: backup.sessoes.filter((x) => x.id === fica.id) })
    expect((await db.exclusoes.toArray()).map((e) => e.id)).toEqual([some.id])
    expect((await db.sync.get('estado'))?.uid).toBe('u1')
  })

  it('apagar tudo não deixa exclusões nem sync', async () => {
    await db.sessoes.add(sessao())
    await db.sync.put({
      chave: 'estado',
      uid: 'u1',
      ultimoEnvio: null,
      ultimoRecebimento: null,
      pendentes: 0,
      ultimoErro: null,
    })
    await apagarTudo()
    expect(await db.exclusoes.count()).toBe(0)
    expect(await db.sync.count()).toBe(0)
    expect(await db.sessoes.count()).toBe(0)
  })
})
