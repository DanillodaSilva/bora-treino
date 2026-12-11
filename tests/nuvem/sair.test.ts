import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import { desligarNuvem, ligarNuvem, sincronizarAgora } from '@/nuvem/motor'
import { MemoriaRepositorio } from '@/nuvem/repositorio'
import { limparLocal, prepararSaida } from '@/nuvem/sair'
import { estadoInicial } from '@/nuvem/sincronizar'
import { haQuanto, pendenteHaMaisDeUmDia, SEM_INTERNET, statusDaNuvem } from '@/nuvem/status'
import { useDescanso } from '@/store/descanso'
import { useUi } from '@/store/ui'
import type { Sessao } from '@/tipos'

const UID = 'conta-1'
const AGORA = new Date('2026-12-11T12:00:00.000Z')

function sessao(): Sessao {
  return {
    id: novoId(),
    data: '2026-12-11',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-12-11T10:00:00.000Z',
    fim: '2026-12-11T11:00:00.000Z',
    sensacao: null,
    notas: null,
  }
}

beforeEach(async () => {
  await apagarTudo()
  await db.sync.put(estadoInicial(UID))
})

afterEach(() => {
  desligarNuvem()
})

describe('status da nuvem', () => {
  const base = { ...estadoInicial(UID), sincronizadoEm: '2026-12-11T11:58:00.000Z' }

  it('tudo salvo mostra há quanto tempo', () => {
    expect(statusDaNuvem(base, false, true, AGORA)).toEqual({
      tipo: 'salvo',
      texto: 'Tudo salvo na nuvem · há 2 min',
    })
  })

  it('sem internet mostra as alterações esperando', () => {
    const estado = { ...base, pendentes: 12, ultimoErro: SEM_INTERNET }
    expect(statusDaNuvem(estado, false, true, AGORA).texto).toBe(
      'Sem internet · 12 alterações esperando',
    )
    expect(statusDaNuvem({ ...base, pendentes: 1 }, false, false, AGORA).texto).toBe(
      'Sem internet · 1 alteração esperando',
    )
  })

  it('sincronizando e erro têm prioridade', () => {
    expect(statusDaNuvem(base, true, true, AGORA).tipo).toBe('sincronizando')
    expect(statusDaNuvem({ ...base, ultimoErro: 'falhou' }, false, true, AGORA)).toEqual({
      tipo: 'erro',
      texto: 'Erro ao salvar na nuvem',
    })
  })

  it('escreve o tempo em minutos, horas e dias', () => {
    expect(haQuanto('2026-12-11T11:59:40.000Z', AGORA)).toBe('agora há pouco')
    expect(haQuanto('2026-12-11T09:00:00.000Z', AGORA)).toBe('há 3 h')
    expect(haQuanto('2026-12-10T11:00:00.000Z', AGORA)).toBe('há 1 dia')
  })

  it('o ponto do Perfil acende só depois de 24 h com pendências', () => {
    const desde = { ...base, pendentes: 3, pendenteDesde: '2026-12-10T11:00:00.000Z' }
    expect(pendenteHaMaisDeUmDia(desde, AGORA)).toBe(true)
    expect(
      pendenteHaMaisDeUmDia({ ...desde, pendenteDesde: '2026-12-11T00:00:00.000Z' }, AGORA),
    ).toBe(false)
    expect(pendenteHaMaisDeUmDia({ ...desde, pendentes: 0 }, AGORA)).toBe(false)
  })
})

describe('sair da conta', () => {
  it('com pendências e sem internet pede confirmação e não apaga nada', async () => {
    const repo = new MemoriaRepositorio()
    repo.offline = true
    ligarNuvem(UID, repo)
    const s = sessao()
    await db.sessoes.add(s)
    let filaAplicada = false
    const preparo = await prepararSaida(async () => {
      filaAplicada = true
    })
    expect(filaAplicada).toBe(true)
    expect(preparo).toEqual({ pronto: false, pendentes: 1 })
    expect(await db.sessoes.get(s.id)).toBeDefined()
    expect((await db.sync.get('estado'))?.pendenteDesde).toBeTruthy()
  })

  it('com internet salva na nuvem antes de sair', async () => {
    const repo = new MemoriaRepositorio()
    ligarNuvem(UID, repo)
    await db.sessoes.add(sessao())
    expect(await prepararSaida(async () => undefined)).toEqual({ pronto: true })
    expect(await repo.contar(UID)).toBe(1)
    expect((await sincronizarAgora())?.estado.sincronizadoEm).toBeTruthy()
  })

  it('"Sair mesmo assim" esvazia o banco e os stores guardados', async () => {
    await db.sessoes.add(sessao())
    useUi.setState({
      tema: 'escuro',
      rapidoLigado: true,
      descansoBloqueio: false,
      lembreteLigado: true,
      lembreteHora: '06:30',
      lembreteDias: [1, 3],
    })
    useDescanso.getState().iniciar('sessao-1', 90)
    await limparLocal()
    for (const t of db.tables) expect(await t.count()).toBe(0)
    expect(useUi.getState().tema).toBe('sistema')
    expect(useUi.getState().rapidoLigado).toBe(false)
    expect(useUi.getState().descansoBloqueio).toBe(true)
    expect(useUi.getState().lembreteLigado).toBe(false)
    expect(useUi.getState().lembreteHora).toBe('18:00')
    expect(useUi.getState().lembreteDias).toBeNull()
    expect(useDescanso.getState().fimEm).toBeNull()
    expect(localStorage.getItem('bora-ui')).toBeNull()
    expect(localStorage.getItem('bora-descanso')).toBeNull()
  })
})
