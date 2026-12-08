import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { gerarRetrato } from '@/db/registroRapido'
import { retratoAtivo } from '@/dominio/registroRapido'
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
      cargaKg: 57.5,
      reps: 10,
    })
    expect(retrato.outros).toHaveLength(10)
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
