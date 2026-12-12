import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import {
  concluirSessao,
  gravarTroca,
  iniciarSessao,
  registrarCheckin,
  salvarPerfil,
} from '@/db/repositorios'
import type { Treino } from '@/tipos'

const QUA = '2026-12-09'
const QUI = '2026-12-10'
const SEX = '2026-12-11'

const pernas: Treino = {
  id: 'c',
  fichaId: 'f',
  letra: 'C',
  nome: 'Pernas',
  dias: [3],
  ordem: 2,
}
const trocas = async () =>
  (await db.perfil.get('perfil'))?.trocasDeDia?.map((t) => [t.de, t.para, t.treinoId])

beforeEach(async () => {
  await apagarTudo()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(`${QUI}T15:00:00.000Z`))
  await db.treinos.add(pernas)
  await salvarPerfil({
    id: 'perfil',
    nome: 'Dan',
    nascimento: null,
    alturaCm: 175,
    pesoMetaKg: null,
    objetivo: 'hipertrofia',
    diasPorSemana: 3,
    experiencia: 'intermediario',
    nomeMascote: 'Capi',
    criadoEm: '2026-11-01T10:00:00.000Z',
  })
  await gravarTroca({ de: QUA, para: SEX, treinoId: 'c' })
})

afterEach(() => {
  vi.useRealTimers()
})

describe('trocas de dia no banco', () => {
  it('grava no perfil e não mexe na ficha', async () => {
    expect(await trocas()).toEqual([[QUA, SEX, 'c']])
    expect((await db.treinos.get('c'))?.dias).toEqual([3])
  })

  it('encaixar de novo atualiza a mesma troca', async () => {
    vi.setSystemTime(new Date(`${QUI}T16:00:00.000Z`))
    await gravarTroca({ de: QUA, para: QUA, treinoId: 'c' })
    expect(await trocas()).toEqual([[QUA, QUA, 'c']])
  })

  it('marcar o dia antes traz a troca para o dia do treino', async () => {
    vi.setSystemTime(new Date(`${QUI}T16:00:00.000Z`))
    await registrarCheckin(QUI, pernas)
    expect(await trocas()).toEqual([[QUA, QUI, 'c']])
  })

  it('concluir o treino antes também traz', async () => {
    vi.setSystemTime(new Date(`${QUI}T16:00:00.000Z`))
    const sessao = await iniciarSessao(pernas, [], QUI)
    expect(await trocas()).toEqual([[QUA, SEX, 'c']])
    await concluirSessao(sessao.id)
    expect(await trocas()).toEqual([[QUA, QUI, 'c']])
  })

  it('treino de outra letra não mexe na troca', async () => {
    await registrarCheckin(QUI, { ...pernas, id: 'a' })
    expect(await trocas()).toEqual([[QUA, SEX, 'c']])
  })

  it('vai e volta no backup', async () => {
    const copia = JSON.parse(JSON.stringify(await exportarBackup()))
    await apagarTudo()
    await importarBackup(copia)
    expect(await trocas()).toEqual([[QUA, SEX, 'c']])
  })
})
