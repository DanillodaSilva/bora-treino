import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import {
  ajustarSerie,
  apagarFicha,
  ativarFicha,
  cancelarSessao,
  concluirSessao,
  definirTreinoDoDia,
  fichaAtiva,
  iniciarSessao,
  marcarSerie,
  salvarFichaCompleta,
  seriesDaSessao,
} from '@/db/repositorios'
import type { ExercicioPlano, Ficha, Treino } from '@/tipos'

function ficha(ativa: boolean): Ficha {
  return {
    id: novoId(),
    nome: 'Ficha',
    inicio: '2026-01-01',
    ativa,
    origem: 'manual',
    observacoes: null,
    criadaEm: '2026-01-01T10:00:00.000Z',
  }
}

function montar(f: Ficha) {
  const treino: Treino = {
    id: novoId(),
    fichaId: f.id,
    letra: 'A',
    nome: 'Treino A',
    dias: [1],
    ordem: 0,
  }
  const ex: ExercicioPlano = {
    id: novoId(),
    treinoId: treino.id,
    ordem: 0,
    nome: 'Supino reto',
    chave: 'supino reto',
    grupo: 'peito',
    series: 3,
    repsMin: 8,
    repsMax: 12,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: 20,
    incrementoKg: 2.5,
    observacao: null,
  }
  return { treino, ex }
}

async function criar(ativa: boolean) {
  const f = ficha(ativa)
  const { treino, ex } = montar(f)
  await salvarFichaCompleta(f, [treino], [ex])
  return { f, treino, ex }
}

function semDatas(valor: unknown): unknown {
  return JSON.parse(
    JSON.stringify(valor, (k, v: unknown) => (k === 'atualizadoEm' ? undefined : v)),
  )
}

beforeEach(async () => {
  await apagarTudo()
})

describe('banco', () => {
  it('ativar ficha desativa a anterior', async () => {
    const a = await criar(true)
    const b = await criar(false)
    await ativarFicha(b.f.id)
    expect((await fichaAtiva())?.id).toBe(b.f.id)
    expect((await db.fichas.get(a.f.id))?.ativa).toBe(false)
    expect((await db.fichas.toArray()).filter((f) => f.ativa)).toHaveLength(1)
  })

  it('apagar ficha mantém sessões e séries', async () => {
    const a = await criar(true)
    const sessao = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    await apagarFicha(a.f.id)
    expect(await db.fichas.count()).toBe(0)
    expect(await db.treinos.count()).toBe(0)
    expect(await db.exercicios.count()).toBe(0)
    expect(await db.sessoes.get(sessao.id)).toBeDefined()
    expect(await db.series.count()).toBe(3)
  })

  it('backup exporta e importa idêntico', async () => {
    const a = await criar(true)
    const sessao = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    const series = await seriesDaSessao(sessao.id)
    await marcarSerie(series[0].id, true)
    await concluirSessao(sessao.id)
    await db.pesagens.add({
      id: novoId(),
      data: '2026-02-01',
      pesoKg: 70,
      cinturaCm: null,
      nota: null,
    })
    const antes = await exportarBackup()
    const json = JSON.parse(JSON.stringify(antes))
    await apagarTudo()
    await importarBackup(json)
    const depois = await exportarBackup()
    expect(semDatas({ ...depois, exportadoEm: '' })).toEqual(
      semDatas({ ...antes, exportadoEm: '' }),
    )
  })

  it('só uma sessão em andamento', async () => {
    const a = await criar(true)
    await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    await expect(iniciarSessao(a.treino, [a.ex], '2026-02-02')).rejects.toThrow()
    expect(await db.sessoes.count()).toBe(1)
  })

  it('iniciarSessao pré-preenche com a última sessão', async () => {
    const a = await criar(true)
    const s1 = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    for (const s of await seriesDaSessao(s1.id)) {
      await db.series.update(s.id, { cargaKg: 40, reps: 10 })
      await marcarSerie(s.id, true)
    }
    await concluirSessao(s1.id)
    const s2 = await iniciarSessao(a.treino, [a.ex], '2026-02-08')
    const series = await seriesDaSessao(s2.id)
    expect(series).toHaveLength(3)
    expect(series.every((s) => s.cargaKg === 40 && s.reps === 10 && !s.feita)).toBe(true)
  })

  it('novo treino usa a última carga do exercício quando a sessão anterior ficou sem carga', async () => {
    const a = await criar(true)
    const s1 = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    for (const s of await seriesDaSessao(s1.id)) {
      await db.series.update(s.id, { cargaKg: 40, reps: 10 })
      await marcarSerie(s.id, true)
    }
    await concluirSessao(s1.id)
    const s2 = await iniciarSessao(a.treino, [a.ex], '2026-02-03')
    for (const s of await seriesDaSessao(s2.id)) {
      await db.series.update(s.id, { cargaKg: null, reps: 10 })
      await marcarSerie(s.id, true)
    }
    await concluirSessao(s2.id)
    const s3 = await iniciarSessao(a.treino, [a.ex], '2026-02-05')
    const series = await seriesDaSessao(s3.id)
    expect(series.every((s) => s.cargaKg === 40)).toBe(true)
  })

  it('marcar uma série passa os valores dela para as próximas', async () => {
    const a = await criar(true)
    const s = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    const [primeira, segunda, terceira] = await seriesDaSessao(s.id)
    await ajustarSerie(primeira.id, { cargaKg: 35 })
    await ajustarSerie(primeira.id, { reps: 6 })
    await db.series.update(segunda.id, { cargaKg: null })
    await ajustarSerie(terceira.id, { cargaKg: 37.5 })
    await marcarSerie(primeira.id, true)
    expect(await db.series.get(segunda.id)).toMatchObject({ cargaKg: 35, reps: 6, feita: false })
    expect(await db.series.get(terceira.id)).toMatchObject({ cargaKg: 37.5, editada: true })
    await ajustarSerie(primeira.id, { reps: 8 })
    expect((await db.series.get(segunda.id))?.reps).toBe(8)
    await marcarSerie(segunda.id, true)
    await ajustarSerie(primeira.id, { cargaKg: 20 })
    expect((await db.series.get(segunda.id))?.cargaKg).toBe(35)
    await marcarSerie(segunda.id, false)
    expect((await db.series.get(terceira.id))?.cargaKg).toBe(37.5)
  })

  it('cancelar apaga o treino em andamento e as séries dele', async () => {
    const a = await criar(true)
    const s = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    const series = await seriesDaSessao(s.id)
    await marcarSerie(series[0].id, true)
    expect(await cancelarSessao(s.id)).toBe(true)
    expect(await db.sessoes.get(s.id)).toBeUndefined()
    expect(await seriesDaSessao(s.id)).toHaveLength(0)
  })

  it('não cancela um treino concluído', async () => {
    const a = await criar(true)
    const s = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    await concluirSessao(s.id)
    expect(await cancelarSessao(s.id)).toBe(false)
    expect(await db.sessoes.get(s.id)).toBeDefined()
  })

  it('concluir sem série feita vira checkin', async () => {
    const a = await criar(true)
    const s = await iniciarSessao(a.treino, [a.ex], '2026-02-01')
    await concluirSessao(s.id)
    const salva = await db.sessoes.get(s.id)
    expect(salva?.tipo).toBe('checkin')
    expect(salva?.status).toBe('concluida')
    expect(salva?.fim).not.toBeNull()
  })

  it('definir o treino de um dia tira o dia dos outros treinos', async () => {
    const { f, treino } = await criar(true)
    const b: Treino = {
      ...treino,
      id: novoId(),
      letra: 'B',
      nome: 'Treino B',
      dias: [1, 3],
      ordem: 1,
    }
    await db.treinos.put(b)
    await definirTreinoDoDia(f.id, 1, treino.id)
    await definirTreinoDoDia(f.id, 5, b.id)
    expect((await db.treinos.get(treino.id))?.dias).toEqual([1])
    expect((await db.treinos.get(b.id))?.dias).toEqual([3, 5])
    await definirTreinoDoDia(f.id, 3, null)
    expect((await db.treinos.get(b.id))?.dias).toEqual([5])
  })
})
