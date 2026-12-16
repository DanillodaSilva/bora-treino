import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { aplicarPendentes, gerarRetrato } from '@/db/registroRapido'
import type { EntradaRapida } from '@/nativo/registroRapido'
import {
  AGORA,
  HOJE,
  SESSAO_ID,
  TREINO_A,
  fixture,
  montarFicha,
  montarSessaoDoFixture,
} from './montar'

function entrada(extra: Partial<EntradaRapida> = {}): EntradaRapida {
  return {
    id: 'a0000000-0000-4000-8000-000000000001',
    criadoEm: '2026-12-07T18:41:12-03:00',
    data: HOJE,
    sessaoId: SESSAO_ID,
    iniciarSessao: null,
    exercicioId: 'e0a00000-0000-4000-8000-000000000002',
    chave: 'supino inclinado com halteres',
    nomeExercicio: 'Supino inclinado com halteres',
    ordemExercicio: 1,
    ordemSerie: 1,
    cargaKg: 17.5,
    reps: 11,
    ...extra,
  }
}

beforeEach(async () => {
  await apagarTudo()
})

describe('aplicarPendentes', () => {
  it('cria a sessão em andamento com o id, o treino e o início da entrada', async () => {
    await montarFicha()
    const nova = 'b0000000-0000-4000-8000-000000000001'
    const r = await aplicarPendentes(
      [
        entrada({
          sessaoId: nova,
          iniciarSessao: { treinoId: TREINO_A, nomeTreino: fixture.treino.nome },
          exercicioId: 'e0a00000-0000-4000-8000-000000000001',
          chave: 'supino reto com barra',
          nomeExercicio: 'Supino reto com barra',
          ordemExercicio: 0,
          ordemSerie: 0,
          cargaKg: 60,
          reps: 10,
        }),
      ],
      AGORA,
    )
    const sessao = await db.sessoes.get(nova)
    expect(sessao).toMatchObject({
      id: nova,
      treinoId: TREINO_A,
      nomeTreino: fixture.treino.nome,
      tipo: 'completa',
      status: 'em_andamento',
      data: HOJE,
      inicio: '2026-12-07T21:41:12.000Z',
      fim: null,
    })
    const series = await db.series.where('sessaoId').equals(nova).toArray()
    expect(series).toHaveLength(16)
    const feitas = series.filter((s) => s.feita)
    expect(feitas).toHaveLength(1)
    expect(feitas[0]).toMatchObject({
      chave: 'supino reto com barra',
      ordem: 0,
      cargaKg: 60,
      reps: 10,
    })
    expect(feitas[0].origemId).toBe(entrada().id)
    expect(r.aplicadas).toEqual([feitas[0].id])
  })

  it('sem iniciarSessao e sem sessão, cria um treino rápido', async () => {
    await montarFicha()
    await aplicarPendentes([entrada({ sessaoId: 'b0000000-0000-4000-8000-000000000002' })], AGORA)
    const sessao = await db.sessoes.get('b0000000-0000-4000-8000-000000000002')
    expect(sessao).toMatchObject({
      treinoId: null,
      nomeTreino: 'Treino rápido',
      status: 'em_andamento',
    })
  })

  it('sessão provisória com outro treino já aberto: grava no treino aberto', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes(
      [
        entrada({
          sessaoId: 'b0000000-0000-4000-8000-000000000003',
          iniciarSessao: { treinoId: TREINO_A, nomeTreino: fixture.treino.nome },
        }),
      ],
      AGORA,
    )
    expect(await db.sessoes.get('b0000000-0000-4000-8000-000000000003')).toBeUndefined()
    expect(await db.sessoes.where('status').equals('em_andamento').count()).toBe(1)
    const alvo = await db.series.where('origemId').equals(entrada().id).first()
    expect(alvo).toMatchObject({ sessaoId: SESSAO_ID, ordemExercicio: 1, ordem: 1, feita: true })
  })

  it('atualiza a série planejada não feita sem criar outra', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const antes = await db.series.where('sessaoId').equals(SESSAO_ID).count()
    await aplicarPendentes([entrada()], AGORA)
    const series = await db.series.where('sessaoId').equals(SESSAO_ID).toArray()
    expect(series).toHaveLength(antes)
    const alvo = series.find((s) => s.ordemExercicio === 1 && s.ordem === 1)
    expect(alvo).toMatchObject({
      cargaKg: 17.5,
      reps: 11,
      feita: true,
      feitaEm: '2026-12-07T21:41:12.000Z',
      origemId: entrada().id,
    })
    expect(alvo?.id).not.toBe(entrada().id)
  })

  it('aplicar a mesma fila duas vezes não duplica nada', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const fila = [
      entrada(),
      entrada({
        id: 'a0000000-0000-4000-8000-000000000002',
        ordemSerie: 2,
        criadoEm: '2026-12-07T18:43:00-03:00',
      }),
      entrada({
        id: 'a0000000-0000-4000-8000-000000000003',
        exercicioId: null,
        chave: 'crucifixo maquina',
        nomeExercicio: 'Crucifixo máquina',
        ordemExercicio: 5,
        ordemSerie: 0,
        criadoEm: '2026-12-07T18:45:00-03:00',
      }),
    ]
    await aplicarPendentes(fila, AGORA)
    const primeira = await db.series.where('sessaoId').equals(SESSAO_ID).sortBy('id')
    const segunda = await aplicarPendentes(fila, AGORA)
    const depois = await db.series.where('sessaoId').equals(SESSAO_ID).sortBy('id')
    expect(depois).toEqual(primeira)
    expect(segunda.aplicadas).toEqual([])
    expect(segunda.tratadas).toHaveLength(3)
  })

  it('série planejada já feita: cria uma série nova', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes([entrada({ ordemSerie: 0 })], AGORA)
    const doExercicio = (await db.series.where('sessaoId').equals(SESSAO_ID).toArray()).filter(
      (s) => s.ordemExercicio === 1,
    )
    expect(doExercicio).toHaveLength(4)
    const nova = doExercicio.find((s) => s.id === entrada().id)
    expect(nova).toMatchObject({ ordem: 0, feita: true, cargaKg: 17.5, reps: 11, grupo: 'peito' })
    expect(doExercicio.find((s) => s.ordem === 0 && s.id !== entrada().id)).toMatchObject({
      cargaKg: 16,
      reps: 12,
    })
  })

  it('nome livre: exercicioId nulo, chave normalizada e grupo pela regra', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes(
      [
        entrada({
          exercicioId: null,
          chave: 'Remada Curvada.',
          nomeExercicio: ' Remada curvada ',
          ordemExercicio: 5,
          ordemSerie: 0,
        }),
      ],
      AGORA,
    )
    const nova = await db.series.get(entrada().id)
    expect(nova).toMatchObject({
      exercicioId: null,
      chave: 'remada curvada',
      nomeExercicio: 'Remada curvada',
      grupo: 'costas',
      ordemExercicio: 5,
    })
  })

  it('descarta e confirma entradas de 8 dias atrás ou do futuro', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const aviso = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const velha = entrada({ id: 'velha', data: '2026-11-29' })
    const futura = entrada({ id: 'futura', data: '2026-12-08' })
    const r = await aplicarPendentes([velha, futura], AGORA)
    expect(r.descartadas.sort()).toEqual(['futura', 'velha'])
    expect(r.tratadas.sort()).toEqual(['futura', 'velha'])
    expect(r.aplicadas).toEqual([])
    expect(await db.series.get('velha')).toBeUndefined()
    expect(await db.series.where('origemId').anyOf(['velha', 'futura']).count()).toBe(0)
    expect(aviso).toHaveBeenCalledTimes(2)
    aviso.mockRestore()
  })

  it('limita carga e repetições fora da faixa', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes([entrada({ cargaKg: 62.3, reps: 120 })], AGORA)
    const alvo = await db.series.where('origemId').equals(entrada().id).first()
    expect(alvo).toMatchObject({ cargaKg: 62.25, reps: 100 })
  })

  it('descarta nome vazio e ordem negativa e corta nome longo', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const aviso = vi.spyOn(console, 'info').mockImplementation(() => undefined)
    const vazia = entrada({ id: 'vazia', exercicioId: null, chave: '', nomeExercicio: '   ' })
    const negativa = entrada({ id: 'negativa', ordemSerie: -1 })
    const longa = entrada({
      id: 'longa',
      exercicioId: null,
      chave: '',
      nomeExercicio: 'x'.repeat(200),
      ordemExercicio: 7,
      ordemSerie: 0,
    })
    const r = await aplicarPendentes([vazia, negativa, longa], AGORA)
    expect(r.descartadas.sort()).toEqual(['negativa', 'vazia'])
    expect(r.aplicadas).toEqual(['longa'])
    const nova = await db.series.get('longa')
    expect(nova?.nomeExercicio).toHaveLength(80)
    aviso.mockRestore()
  })

  describe('troca feita no popup', () => {
    const crucifixo = (parcial: Partial<EntradaRapida> = {}) =>
      entrada({
        exercicioId: null,
        chave: 'crucifixo maquina',
        nomeExercicio: 'Crucifixo máquina',
        ordemSerie: 1,
        cargaKg: 30,
        reps: 12,
        trocaDe: { chave: 'supino inclinado com halteres', ordemExercicio: 1 },
        ...parcial,
      })
    const doBloco = async () =>
      (await db.series.where('sessaoId').equals(SESSAO_ID).toArray())
        .filter((s) => s.ordemExercicio === 1)
        .sort((a, b) => a.ordem - b.ordem)

    it('as feitas ficam, as pendentes viram do exercício novo e a ficha não muda', async () => {
      const banco = await montarFicha()
      await montarSessaoDoFixture(banco)
      const fichaAntes = await db.exercicios.toArray()
      await aplicarPendentes([crucifixo()], AGORA)
      const bloco = await doBloco()
      expect(bloco.map((s) => [s.chave, s.feita])).toEqual([
        ['supino inclinado com halteres', true],
        ['crucifixo maquina', true],
        ['crucifixo maquina', false],
      ])
      expect(bloco[0]).toMatchObject({ cargaKg: 16, reps: 12 })
      expect(bloco[2]).toMatchObject({
        nomeExercicio: 'Crucifixo máquina',
        trocadoDe: 'supino inclinado com halteres',
        exercicioId: null,
        grupo: 'peito',
        cargaKg: 30,
        reps: 12,
      })
      expect(await db.exercicios.toArray()).toEqual(fichaAntes)
      const retrato = await gerarRetrato({ ligado: true, modo: 'andamento' }, AGORA)
      expect(retrato.exercicios[1]).toMatchObject({
        chave: 'crucifixo maquina',
        noLugarDe: 'Supino inclinado com halteres',
      })
    })

    it('a mesma entrada duas vezes, e a seguinte com a mesma troca, não trocam de novo', async () => {
      const banco = await montarFicha()
      await montarSessaoDoFixture(banco)
      await aplicarPendentes([crucifixo()], AGORA)
      const antes = await doBloco()
      await aplicarPendentes([crucifixo()], AGORA)
      expect(await doBloco()).toEqual(antes)
      await aplicarPendentes(
        [crucifixo({ id: 'outra', ordemSerie: 2, criadoEm: '2026-12-07T18:44:00-03:00' })],
        AGORA,
      )
      const bloco = await doBloco()
      expect(bloco).toHaveLength(3)
      expect(bloco.every((s) => s.feita)).toBe(true)
    })
  })

  it('a série do popup passa os valores para as pendentes', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes([entrada({ cargaKg: 20, reps: 8 })], AGORA)
    const terceira = (await db.series.where('sessaoId').equals(SESSAO_ID).toArray()).find(
      (s) => s.ordemExercicio === 1 && s.ordem === 2,
    )
    expect(terceira).toMatchObject({ cargaKg: 20, reps: 8, feita: false })
  })
})
