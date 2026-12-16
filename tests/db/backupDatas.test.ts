import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import type { Sessao } from '@/tipos'

function sessao(): Sessao {
  return {
    id: novoId(),
    data: '2026-12-10',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-12-10T10:00:00.000Z',
    fim: '2026-12-10T11:00:00.000Z',
    sensacao: null,
    notas: null,
  }
}

beforeEach(async () => {
  await apagarTudo()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-11T08:00:00.000Z'))
})

afterEach(() => {
  vi.useRealTimers()
})

describe('backup com datas de alteração', () => {
  it('exporta atualizadoEm e nunca a marca local da sincronização', async () => {
    const s = sessao()
    await db.sessoes.add(s)
    await db.table('sessoes').toCollection().modify({ sincronizadoEm: '2026-12-11T08:00:00.000Z' })
    const dados = await exportarBackup()
    expect(dados.sessoes[0].atualizadoEm).toBe('2026-12-11T08:00:00.000Z')
    expect(dados.sessoes[0]).not.toHaveProperty('sincronizadoEm')
  })

  it('backup antigo sem atualizadoEm entra com a hora da importação', async () => {
    const antigo = {
      app: 'bora',
      versao: 1,
      exportadoEm: '2026-11-01T10:00:00.000Z',
      perfil: null,
      fichas: [],
      treinos: [],
      exercicios: [],
      sessoes: [sessao()],
      series: [],
      pesagens: [],
    }
    vi.setSystemTime(new Date('2026-12-11T09:30:00.000Z'))
    await importarBackup(antigo)
    const [s] = await db.sessoes.toArray()
    expect(s.atualizadoEm).toBe('2026-12-11T09:30:00.000Z')
  })

  it('cardios e corrigidaEm vão e voltam iguais', async () => {
    const extra: Partial<Sessao> = {
      cardioMin: 25,
      cardios: [{ id: 'c', tipo: 'esteira', minutos: 25, distanciaKm: 4.2 }],
      corrigidaEm: '2026-12-10T12:00:00.000Z',
    }
    const s = { ...sessao(), ...extra }
    await db.sessoes.add(s)
    const dados = JSON.parse(JSON.stringify(await exportarBackup()))
    await apagarTudo()
    await importarBackup(dados)
    expect(await db.sessoes.get(s.id)).toMatchObject(extra)
  })

  it('reimportar um backup novo regrava as linhas como alteração local', async () => {
    await db.sessoes.add(sessao())
    const dados = await exportarBackup()
    vi.setSystemTime(new Date('2026-12-11T10:00:00.000Z'))
    await importarBackup(dados)
    const [s] = await db.sessoes.toArray()
    expect(s.atualizadoEm).toBe('2026-12-11T10:00:00.000Z')
    expect(await db.exclusoes.count()).toBe(0)
  })
})
