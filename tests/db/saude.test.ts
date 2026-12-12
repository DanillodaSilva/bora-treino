import Dexie from 'dexie'
import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { BancoBora, db, novoId } from '@/db/banco'
import { TABELAS_SINCRONIZADAS } from '@/db/marcarAlteracoes'
import { apagarPesagem, marcarResumoVisto, salvarPesagem } from '@/db/repositorios'
import { gravarPassos, importarPesos } from '@/db/saude'
import type { Perfil } from '@/tipos'

const PERFIL: Perfil = {
  id: 'perfil',
  nome: 'Dani',
  nascimento: null,
  alturaCm: 170,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 3,
  experiencia: 'iniciante',
  nomeMascote: 'Capi',
  criadoEm: '2026-12-01T10:00:00.000Z',
}

const lido = { id: 'hc-1', quando: new Date('2026-12-08T08:00:00').toISOString(), kg: 82.43 }

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put(PERFIL)
})

describe('importação do Health Connect', () => {
  it('importa uma vez só e não volta depois de apagar', async () => {
    expect(await importarPesos([lido])).toBe(1)
    expect(await importarPesos([lido])).toBe(0)
    const [salva] = await db.pesagens.toArray()
    expect(salva).toMatchObject({
      id: 'saude-2026-12-08',
      data: '2026-12-08',
      pesoKg: 82.4,
      origem: 'health_connect',
      origemId: 'hc-1',
    })

    await apagarPesagem(salva.id)
    expect((await db.perfil.get('perfil'))?.saudeIgnorados).toEqual(['hc-1'])
    expect(await importarPesos([lido])).toBe(0)
    expect(await db.pesagens.count()).toBe(0)

    await salvarPesagem(salva)
    expect((await db.perfil.get('perfil'))?.saudeIgnorados).toEqual([])
    expect(await db.pesagens.count()).toBe(1)
  })

  it('a manual registrada no mesmo dia substitui a importada', async () => {
    await importarPesos([lido])
    await salvarPesagem({
      id: novoId(),
      data: '2026-12-08',
      pesoKg: 81,
      cinturaCm: null,
      nota: null,
    })
    expect(await importarPesos([lido])).toBe(0)
    const lista = await db.pesagens.toArray()
    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({ pesoKg: 81 })
    expect(lista[0].origem).toBeUndefined()
  })

  it('tira a importada quando a manual do dia chega da nuvem', async () => {
    await importarPesos([lido])
    await db.pesagens.put({
      id: 'outra',
      data: '2026-12-08',
      pesoKg: 81,
      cinturaCm: null,
      nota: null,
    })
    await importarPesos([lido])
    expect((await db.pesagens.toArray()).map((p) => p.id)).toEqual(['outra'])
  })

  it('regrava os passos a cada leitura', async () => {
    await gravarPassos([{ data: '2026-12-07', total: 10 }], 'a')
    await gravarPassos([{ data: '2026-12-08', total: 20 }], 'b')
    expect(await db.passos.toArray()).toEqual([{ data: '2026-12-08', total: 20, lidoEm: 'b' }])
  })

  it('o backup leva a origem e as listas do perfil', async () => {
    await importarPesos([lido])
    await db.perfil.update('perfil', { saudeIgnorados: ['hc-0'] })
    await marcarResumoVisto('2026-11')
    await marcarResumoVisto('2026-11')
    const backup = await exportarBackup()
    await apagarTudo()
    await importarBackup(backup)
    expect((await db.pesagens.toArray())[0]).toMatchObject({ origemId: 'hc-1' })
    expect(await db.perfil.get('perfil')).toMatchObject({
      saudeIgnorados: ['hc-0'],
      resumosVistos: ['2026-11'],
    })
  })
})

describe('Dexie 4 para 5', () => {
  it('não perde nada e deixa os passos fora da sincronização', async () => {
    const nome = `migra-${novoId()}`
    const antigo = new Dexie(nome)
    antigo.version(4).stores({
      perfil: 'id, atualizadoEm',
      fichas: 'id, ativa, atualizadoEm',
      treinos: 'id, fichaId, atualizadoEm',
      exercicios: 'id, treinoId, chave, atualizadoEm',
      sessoes: 'id, data, status, treinoId, atualizadoEm',
      series: 'id, sessaoId, chave, [chave+sessaoId], origemId, atualizadoEm',
      pesagens: 'id, data, atualizadoEm',
      pacotes: 'sessaoId',
      exclusoes: 'id, tabela, em',
      sync: 'chave',
    })
    await antigo.open()
    const pesagem = { id: 'p1', data: '2026-12-01', pesoKg: 80, cinturaCm: null, nota: 'oi' }
    const em = '2026-12-01T10:00:00.000Z'
    await antigo.table('pesagens').add({ ...pesagem, atualizadoEm: em })
    await antigo.table('perfil').add({ ...PERFIL, atualizadoEm: em })
    antigo.close()

    const novo = new BancoBora(nome)
    await novo.open()
    expect(novo.verno).toBe(5)
    expect(await novo.pesagens.toArray()).toEqual([{ ...pesagem, atualizadoEm: em }])
    expect((await novo.perfil.get('perfil'))?.atualizadoEm).toBe(em)
    expect(await novo.passos.count()).toBe(0)
    expect(TABELAS_SINCRONIZADAS as readonly string[]).not.toContain('passos')
    await novo.passos.put({ data: '2026-12-01', total: 1, lidoEm: em })
    expect(await novo.exclusoes.count()).toBe(0)
    novo.close()
  })
})
