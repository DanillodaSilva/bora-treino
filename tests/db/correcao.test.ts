import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import {
  abrirCorrecao,
  apagarTreino,
  prepararEsquecido,
  restaurarTreino,
  salvarCorrecao,
} from '@/db/correcao'
import { iniciarSessao } from '@/db/repositorios'
import { mudarSerie, podeLancar, rascunhoDe, sessaoDoRascunho } from '@/dominio/correcao'
import { recordesDaSessao } from '@/dominio/mascote'
import type { ExercicioPlano, MetaCarga, Perfil, Serie, Sessao } from '@/tipos'

const CHAVE = 'supino reto com barra'
const perfil = {
  id: 'perfil',
  nome: 'Danillo',
  diasPorSemana: 3,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-01-01T10:00:00.000Z',
} as Perfil

const plano: ExercicioPlano = {
  id: 'plano',
  treinoId: 'treino',
  ordem: 0,
  nome: 'Supino reto com barra',
  chave: CHAVE,
  grupo: 'peito',
  series: 2,
  repsMin: 8,
  repsMax: 10,
  repsTexto: null,
  descansoSeg: 90,
  cargaInicialKg: null,
  incrementoKg: 2.5,
  observacao: null,
}

function sessao(id: string, data: string, extra: Partial<Sessao> = {}): Sessao {
  return {
    id,
    data,
    treinoId: 'treino',
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: `${data}T21:00:00.000Z`,
    fim: `${data}T22:00:00.000Z`,
    sensacao: null,
    notas: null,
    ...extra,
  }
}

function serie(id: string, sessaoId: string, cargaKg: number, extra: Partial<Serie> = {}): Serie {
  return {
    id,
    sessaoId,
    exercicioId: 'plano',
    nomeExercicio: plano.nome,
    chave: CHAVE,
    grupo: 'peito',
    ordemExercicio: 0,
    ordem: 0,
    cargaKg,
    reps: 10,
    feita: true,
    feitaEm: '2026-12-01T21:10:00.000Z',
    ...extra,
  }
}

async function montar() {
  await db.perfil.put(perfil)
  await db.exercicios.put(plano)
  await db.sessoes.bulkPut([sessao('s1', '2026-12-01'), sessao('s2', '2026-12-03')])
  await db.series.bulkPut([
    serie('a', 's1', 50),
    serie('b', 's2', 80),
    serie('c', 's2', 60, { ordem: 1 }),
  ])
}

const semCarimbo = (linhas: object[]) =>
  linhas.map((l) => ({ ...l, atualizadoEm: undefined, corrigidaEm: undefined }))

async function tudo() {
  return {
    sessoes: await db.sessoes.orderBy('id').toArray(),
    series: await db.series.orderBy('id').toArray(),
  }
}

describe('corrigir um treino concluído', () => {
  beforeEach(async () => {
    await apagarTudo()
    await montar()
  })

  it('baixar a carga que era recorde passa o recorde para a segunda melhor', async () => {
    const aberto = (await abrirCorrecao('s2'))!
    const recordes = async () => {
      const { sessoes, series } = await tudo()
      return recordesDaSessao('s2', sessoes, series).map((s) => s.id)
    }
    expect(await recordes()).toEqual(['b'])
    await salvarCorrecao({ ...aberto, series: mudarSerie(aberto.series, 'b', { cargaKg: 55 }) })
    expect(await recordes()).toEqual(['c'])
    expect((await db.sessoes.get('s2'))?.corrigidaEm).toBeTruthy()
  })

  it('salvar sem mudar nada não muda nenhuma série', async () => {
    const antes = await tudo()
    const aberto = (await abrirCorrecao('s2'))!
    const r = rascunhoDe(aberto.sessao, aberto.series)
    await salvarCorrecao({ sessao: sessaoDoRascunho(r), series: r.series })
    const depois = await tudo()
    expect(depois.series).toEqual(antes.series)
    expect(semCarimbo(depois.sessoes)).toEqual(semCarimbo(antes.sessoes))
  })

  it('desmarcar todas vira presença marcada', async () => {
    const { sessao: s, series } = (await abrirCorrecao('s2'))!
    await salvarCorrecao({ sessao: s, series: series.map((x) => ({ ...x, feita: false })) })
    expect((await db.sessoes.get('s2'))?.tipo).toBe('checkin')
    expect((await db.series.get('b'))?.feitaEm).toBeNull()
  })

  it('só apaga as séries tiradas deste treino', async () => {
    const { sessao: s, series } = (await abrirCorrecao('s2'))!
    await salvarCorrecao({ sessao: s, series: series.filter((x) => x.id !== 'c') })
    expect((await db.series.orderBy('id').toArray()).map((x) => x.id)).toEqual(['a', 'b'])
  })

  it('um erro no meio não grava nada', async () => {
    const antes = await tudo()
    const aberto = (await abrirCorrecao('s2'))!
    const falha = vi.spyOn(db.series, 'bulkPut').mockRejectedValueOnce(new Error('cheio'))
    await expect(
      salvarCorrecao({ ...aberto, series: mudarSerie(aberto.series, 'b', { cargaKg: 55 }) }),
    ).rejects.toThrow()
    falha.mockRestore()
    expect(await tudo()).toEqual(antes)
  })

  it('apagar e desfazer volta igual, com os mesmos ids', async () => {
    const antes = await tudo()
    const apagado = (await apagarTreino('s2'))!
    expect(await db.series.where('sessaoId').equals('s2').count()).toBe(0)
    expect(await db.series.get('a')).toBeTruthy()
    await restaurarTreino(apagado)
    const depois = await tudo()
    expect(semCarimbo(depois.sessoes)).toEqual(semCarimbo(antes.sessoes))
    expect(semCarimbo(depois.series)).toEqual(semCarimbo(antes.series))
    expect(await db.exclusoes.count()).toBe(0)
  })

  it('muda a sugestão de hoje só nas séries que ainda não foram mexidas', async () => {
    const treino = { id: 'treino', fichaId: 'f', letra: 'A', nome: 'A', dias: [], ordem: 0 }
    const hoje = await iniciarSessao(treino, [plano], '2026-12-05')
    const [primeira, segunda] = await db.series.where('sessaoId').equals(hoje.id).toArray()
    await db.series.update(segunda.id, { cargaKg: 77, editada: true })
    const aberto = (await abrirCorrecao('s2'))!
    await salvarCorrecao({
      ...aberto,
      series: mudarSerie(aberto.series, primeira.ordem === 0 ? 'b' : 'c', { cargaKg: 65 }),
    })
    expect((await db.series.get(primeira.id))?.cargaKg).toBe(65)
    expect((await db.series.get(segunda.id))?.cargaKg).toBe(77)
  })
})

describe('metas de carga na correção', () => {
  const meta = (extra: Partial<MetaCarga> = {}): MetaCarga => ({
    id: 'm',
    chave: CHAVE,
    nome: plano.nome,
    tipo: 'carga',
    alvo: 80,
    reps: 8,
    ate: null,
    inicio: 60,
    criadaEm: '2026-11-20T12:00:00.000Z',
    batidaEm: '2026-12-03',
    atualizadaEm: '2026-12-03T22:00:00.000Z',
    ...extra,
  })
  const batidaEm = async () => (await db.perfil.get('perfil'))?.metasCarga?.[0].batidaEm
  const mudarCarga = async (sessaoId: string, id: string, cargaKg: number) => {
    const aberto = (await abrirCorrecao(sessaoId))!
    await salvarCorrecao({ ...aberto, series: mudarSerie(aberto.series, id, { cargaKg }) })
  }

  beforeEach(async () => {
    await apagarTudo()
    await montar()
    await db.perfil.update('perfil', { metasCarga: [meta()] })
  })

  it('sem a série que bateu, a meta volta a ficar ativa', async () => {
    await mudarCarga('s2', 'b', 60)
    expect(await batidaEm()).toBeNull()
  })

  it('se outro treino também bate, a meta fica com a data dele', async () => {
    await db.sessoes.put(sessao('s3', '2026-12-05'))
    await db.series.put(serie('d', 's3', 82.5))
    await mudarCarga('s2', 'b', 60)
    expect(await batidaEm()).toBe('2026-12-05')
  })

  it('uma correção que bate marca a data daquele treino', async () => {
    await db.perfil.update('perfil', { metasCarga: [meta({ alvo: 90, batidaEm: null })] })
    await mudarCarga('s1', 'a', 90)
    expect(await batidaEm()).toBe('2026-12-01')
  })

  it('mexer em outra coisa de um treino mais velho que a meta não bate a meta', async () => {
    await db.perfil.update('perfil', {
      metasCarga: [meta({ criadaEm: '2026-12-10T12:00:00.000Z', batidaEm: null })],
    })
    const aberto = (await abrirCorrecao('s2'))!
    await salvarCorrecao({ ...aberto, sessao: { ...aberto.sessao, notas: 'ok' } })
    expect(await batidaEm()).toBeNull()
    await restaurarTreino((await apagarTreino('s2'))!)
    expect(await batidaEm()).toBeNull()
  })

  it('apagar reabre a meta e desfazer devolve a data', async () => {
    const apagado = (await apagarTreino('s2'))!
    expect(await batidaEm()).toBeNull()
    await restaurarTreino(apagado)
    expect(await batidaEm()).toBe('2026-12-03')
  })
})

describe('treino esquecido', () => {
  beforeEach(async () => {
    await apagarTudo()
    await montar()
    await db.treinos.put({
      id: 'treino',
      fichaId: 'f',
      letra: 'A',
      nome: 'Superior',
      dias: [1],
      ordem: 0,
    })
  })

  it('sugere a carga do último treino antes daquele dia, com as séries desmarcadas', async () => {
    const { sessao: s, series } = (await prepararEsquecido('2026-12-02', 'treino'))!
    expect(series.map((x) => x.cargaKg)).toEqual([50, 50])
    expect(series.some((x) => x.feita)).toBe(false)
    expect(s.fim).toBe(s.inicio)
    expect(await db.sessoes.count()).toBe(2)
  })

  it('grava sem marca de correção', async () => {
    const { sessao: s, series } = (await prepararEsquecido('2026-12-02', 'treino'))!
    await salvarCorrecao({ sessao: s, series: series.map((x) => ({ ...x, feita: true })) }, true)
    const salvo = (await db.sessoes.get(s.id))!
    expect(salvo).toMatchObject({ tipo: 'completa', status: 'concluida', data: '2026-12-02' })
    expect(salvo.corrigidaEm).toBeUndefined()
    expect((await db.series.get(series[0].id))?.feitaEm).toBe(s.inicio)
  })

  it('pode até 30 dias atrás', () => {
    expect(podeLancar('2026-11-16', '2026-12-16')).toBe(true)
    expect(podeLancar('2026-11-15', '2026-12-16')).toBe(false)
    expect(podeLancar('2026-12-17', '2026-12-16')).toBe(false)
  })
})

describe('data e hora do rascunho', () => {
  const base = sessao('s', '2026-12-03')

  it('mudar a data leva o horário junto e guarda a duração', () => {
    const r = { ...rascunhoDe(base, []), data: '2026-12-02' }
    const nova = sessaoDoRascunho(r)
    expect(nova.data).toBe('2026-12-02')
    expect(nova.inicio).toBe('2026-12-02T21:00:00.000Z')
    expect(nova.fim).toBe('2026-12-02T22:00:00.000Z')
  })

  it('sem duração, o fim é igual ao começo', () => {
    const nova = sessaoDoRascunho({ ...rascunhoDe(base, []), minutos: null })
    expect(nova.fim).toBe(nova.inicio)
  })
})
