import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { aplicarPendentes, gerarRetrato } from '@/db/registroRapido'
import { definirUnidade } from '@/db/repositorios'
import type { EntradaRapida } from '@/nativo/registroRapido'
import type { Perfil } from '@/tipos'
import { AGORA, HOJE, SESSAO_ID, montarFicha, montarSessaoDoFixture } from './montar'

const perfil: Perfil = {
  id: 'perfil',
  nome: 'Teste',
  nascimento: null,
  alturaCm: 170,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 4,
  experiencia: 'iniciante',
  nomeMascote: 'Capi',
  criadoEm: '2026-11-23T10:00:00.000Z',
}

const CHAVE = 'supino inclinado com halteres'

function entrada(extra: Partial<EntradaRapida> = {}): EntradaRapida {
  return {
    id: 'b0000000-0000-4000-8000-000000000001',
    criadoEm: '2026-12-07T18:41:12-03:00',
    data: HOJE,
    sessaoId: SESSAO_ID,
    iniciarSessao: null,
    exercicioId: 'e0a00000-0000-4000-8000-000000000002',
    chave: CHAVE,
    nomeExercicio: 'Supino inclinado com halteres',
    ordemExercicio: 1,
    ordemSerie: 1,
    cargaKg: 7,
    unidade: 'placa',
    reps: 11,
    ...extra,
  }
}

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put(perfil)
})

describe('placas', () => {
  it('o retrato manda a unidade, o passo de 1 placa e os valores em placas', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: null })
    const retrato = await gerarRetrato({ ligado: true, modo: 'andamento' }, AGORA)
    const ex = retrato.exercicios.find((e) => e.chave === CHAVE)!
    expect(ex).toMatchObject({ unidade: 'placa', incrementoKg: 1, ultima: null })
    expect(ex.series.every((s) => s.cargaKg === null)).toBe(true)
    expect(retrato.exercicios[0].unidade).toBeUndefined()
  })

  it('a entrada em placas grava as placas e calcula os kg pelo peso da placa', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: 5 })
    await aplicarPendentes([entrada()], AGORA)
    const alvo = await db.series.where('origemId').equals(entrada().id).first()
    expect(alvo).toMatchObject({ placas: 7, cargaKg: 35, reps: 11, feita: true })
  })

  it('mudar o peso da placa recalcula os kg das séries em placas', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: null })
    await aplicarPendentes([entrada()], AGORA)
    const id = (await db.series.where('origemId').equals(entrada().id).first())!.id
    expect((await db.series.get(id))?.cargaKg).toBeNull()
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: 10 })
    expect((await db.series.get(id))?.cargaKg).toBe(70)
    expect((await db.perfil.get('perfil'))?.unidades?.[CHAVE]).toEqual({
      unidade: 'placa',
      kgPorPlaca: 10,
    })
  })

  it('trocar a unidade converte só as séries por fazer do treino em andamento', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    const doTreino = await db.series.where('sessaoId').equals(SESSAO_ID).toArray()
    const alvo = doTreino.filter((s) => s.chave === CHAVE)
    const [feita, pendente] = alvo
    await db.series.update(feita.id, { feita: true, cargaKg: 20 })
    await db.series.update(pendente.id, { feita: false, cargaKg: 20 })
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: null })
    expect(await db.series.get(feita.id)).toMatchObject({ cargaKg: 20 })
    expect(await db.series.get(pendente.id)).toMatchObject({ cargaKg: null, placas: null })
    await db.series.update(pendente.id, { cargaKg: 20, placas: null })
    await definirUnidade(CHAVE, { unidade: 'placa', kgPorPlaca: 5 })
    expect(await db.series.get(pendente.id)).toMatchObject({ cargaKg: 20, placas: 4 })
    await definirUnidade(CHAVE, { unidade: 'kg', kgPorPlaca: 5 })
    expect(await db.series.get(pendente.id)).toMatchObject({ cargaKg: 20, placas: null })
  })

  it('entrada antiga sem unidade continua em kg', async () => {
    const banco = await montarFicha()
    await montarSessaoDoFixture(banco)
    await aplicarPendentes([entrada({ unidade: undefined, cargaKg: 17.5 })], AGORA)
    const alvo = await db.series.where('origemId').equals(entrada().id).first()
    expect(alvo).toMatchObject({ cargaKg: 17.5, placas: null })
  })
})
