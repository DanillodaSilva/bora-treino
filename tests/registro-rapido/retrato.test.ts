import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { gerarRetrato } from '@/db/registroRapido'
import { retratoAtivo } from '@/dominio/registroRapido'
import { normalizarNome } from '@/dominio/formatos'
import type { ExercicioPlano, Perfil } from '@/tipos'
import formatos from '../fixtures/registro-rapido-formatos.json'
import { AGORA, HOJE, fixture, montarFicha, montarSessaoDoFixture } from './montar'

const ligado = { ligado: true, modo: 'andamento' as const }

beforeEach(async () => {
  await apagarTudo()
})

describe('montarRetrato', () => {
  it('gera o retrato igual ao exemplo compartilhado com o Java', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const retrato = await gerarRetrato(ligado, AGORA)
    expect({ ...retrato, geradoEm: fixture.geradoEm }).toEqual(fixture)
    expect(retrato.geradoEm).toMatch(/^2026-12-07T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/)
  })

  it('sem sessão no modo dia todo usa o treino planejado de hoje', async () => {
    await montarFicha()
    const retrato = await gerarRetrato({ ligado: true, modo: 'diaTodo' }, AGORA)
    expect(retrato.ativo).toBe(true)
    expect(retrato.sessao).toBeNull()
    expect(retrato.treino?.letra).toBe('A')
    expect(retrato.exercicios.map((e) => e.series.length)).toEqual([4, 3, 3, 3, 3])
    expect(retrato.exercicios[0].series[0]).toEqual({
      ordem: 0,
      feita: false,
      pulada: false,
      feitaEm: null,
      editada: false,
      cargaKg: 57.5,
      reps: 10,
      vez: 0,
    })
    expect(retrato.outros).toHaveLength(10)
  })

  it('formatos novos: igual ao exemplo compartilhado com o Java', async () => {
    const { planoA, treinos } = await montarFicha()
    const [a, b, c, d, e] = planoA.map((p) => p.id)
    const trocar = (id: string, nome: string, extra: Partial<ExercicioPlano>) =>
      db.exercicios.update(id, { nome, chave: normalizarNome(nome), ...extra })
    await trocar(a, 'Supino reto com barra', { conjunto: 'bi', series: 3 })
    await trocar(b, 'Barra fixa', { conjunto: 'bi', series: 2, cargaInicialKg: null })
    await trocar(c, 'Prancha', {
      tipo: 'tempo',
      segMin: 30,
      segMax: 45,
      repsMax: null,
      series: 2,
      cargaInicialKg: null,
    })
    await db.exercicios.bulkDelete([d, e])
    await db.treinos.delete(treinos[2].id)
    const daB = (await db.exercicios.toArray()).filter((x) => x.treinoId.endsWith('b'))
    await db.exercicios.bulkDelete(daB.slice(1).map((x) => x.id))
    await trocar(daB[0].id, 'Cadeirinha', { tipo: 'tempo', segMin: 60, segMax: 60, repsMax: null })
    await db.exercicios.update(daB[0].id, { cargaInicialKg: null })
    await db.perfil.put({
      id: 'perfil',
      unidades: { 'barra fixa': { unidade: 'corpo', kgPorPlaca: null, pctCorpo: 100 } },
    } as unknown as Perfil)
    const anterior = await db.sessoes.get('5e550000-0000-4000-8000-000000000000')
    const [base] = await db.series.where('sessaoId').equals(anterior!.id).toArray()
    await db.series.put({
      ...base,
      id: 'barra-antes',
      exercicioId: b,
      nomeExercicio: 'Barra fixa',
      chave: 'barra fixa',
      cargaKg: 62.5,
      corpoKg: 82.5,
      ajusteKg: -20,
      reps: 8,
    })
    const retrato = await gerarRetrato({ ligado: true, modo: 'diaTodo' }, AGORA)
    expect({ ...retrato, geradoEm: formatos.geradoEm }).toEqual(formatos)
    expect(retrato.exercicios.map((x) => x.series.map((s) => s.vez))).toEqual([
      [0, 2, 4],
      [1, 3],
      [5, 6],
    ])
  })

  it('sem sessão no modo padrão fica inativo e sem exercícios', async () => {
    await montarFicha()
    const retrato = await gerarRetrato(ligado, AGORA)
    expect(retrato.ativo).toBe(false)
    expect(retrato.exercicios).toEqual([])
  })

  it('check-in de hoje conta como dia concluído', async () => {
    await montarFicha()
    await db.sessoes.add({
      id: 'checkin',
      data: HOJE,
      treinoId: null,
      nomeTreino: 'Treino livre',
      tipo: 'checkin',
      status: 'concluida',
      inicio: '2026-12-07T12:00:00.000Z',
      fim: '2026-12-07T12:00:00.000Z',
      sensacao: null,
      notas: null,
    })
    const retrato = await gerarRetrato({ ligado: true, modo: 'diaTodo' }, AGORA)
    expect(retrato.ativo).toBe(false)
  })
})

describe('retratoAtivo', () => {
  const base = { ligado: true, emAndamento: false, treinoHoje: true, concluidaHoje: false }

  it('modo padrão sem sessão: inativo', () => {
    expect(retratoAtivo({ ...base, modo: 'andamento' })).toBe(false)
  })

  it('modo padrão com sessão: ativo', () => {
    expect(retratoAtivo({ ...base, modo: 'andamento', emAndamento: true })).toBe(true)
  })

  it('dia todo em dia de treino sem sessão concluída: ativo', () => {
    expect(retratoAtivo({ ...base, modo: 'diaTodo' })).toBe(true)
  })

  it('dia todo com o dia já concluído: inativo', () => {
    expect(retratoAtivo({ ...base, modo: 'diaTodo', concluidaHoje: true })).toBe(false)
  })

  it('recurso desligado: inativo', () => {
    expect(retratoAtivo({ ...base, ligado: false, modo: 'diaTodo', emAndamento: true })).toBe(false)
  })
})
