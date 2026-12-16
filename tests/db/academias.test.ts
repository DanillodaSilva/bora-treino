import { beforeEach, describe, expect, it } from 'vitest'
import {
  adicionarAcademia,
  escolherAcademia,
  esconderAcademia,
  renomearAcademia,
} from '@/db/academias'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { mudarRepeticoes, salvarMeta } from '@/db/evolucao'
import { aplicarPendentes, gerarRetrato } from '@/db/registroRapido'
import {
  ajustarSerie,
  concluirSessao,
  definirUnidade,
  desfazerAcademia,
  iniciarSessao,
  marcarSerie,
  seriesDaSessao,
  trocarAcademiaDaSessao,
  ultimasSeriesDaLinha,
} from '@/db/repositorios'
import { definirRelogio, somarDias } from '@/dominio/datas'
import { metasAtivas } from '@/dominio/metas'
import type { EntradaRapida } from '@/nativo/registroRapido'
import type { Perfil } from '@/tipos'
import { AGORA, HOJE, montarFicha, type Banco } from '../registro-rapido/montar'

const HORA = '18:40:00'
const LEG = 'leg press 45'
const perfil: Perfil = {
  id: 'perfil',
  nome: 'Teste',
  nascimento: null,
  alturaCm: 170,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 3,
  experiencia: 'iniciante',
  nomeMascote: 'Capi',
  criadoEm: '2026-11-23T10:00:00.000Z',
}
const diaTodo = { ligado: true, modo: 'diaTodo' as const }

let banco: Banco
let smart: string
let bluefit: string

async function nova(nome: string): Promise<string> {
  const r = await adicionarAcademia(nome)
  if ('erro' in r) throw new Error(r.erro)
  return r.academia.id
}

async function treinar(data: string, carga: number, reps = 10): Promise<string> {
  definirRelogio(`${data}T${HORA}`)
  const pernas = banco.treinos[2]
  const planos = banco.exercicios.filter((e) => e.treinoId === pernas.id)
  const sessao = await iniciarSessao(pernas, planos, data)
  const doLeg = (await seriesDaSessao(sessao.id)).filter((s) => s.chave === LEG)
  await ajustarSerie(doLeg[0].id, { cargaKg: carga, reps })
  for (const s of doLeg) await marcarSerie(s.id, true)
  await concluirSessao(sessao.id)
  return sessao.id
}

async function comecarPernas(data = HOJE) {
  definirRelogio(`${data}T${HORA}`)
  const pernas = banco.treinos[2]
  const planos = banco.exercicios.filter((e) => e.treinoId === pernas.id)
  return iniciarSessao(pernas, planos, data)
}

const legDe = async (id: string) => (await seriesDaSessao(id)).filter((s) => s.chave === LEG)

beforeEach(async () => {
  definirRelogio(`${HOJE}T${HORA}`)
  await apagarTudo()
  await db.perfil.put(perfil)
  banco = await montarFicha()
})

describe('cadastro', () => {
  it('a primeira é a principal e fica com o histórico', async () => {
    const antes = await treinar(somarDias(HOJE, -6), 70)
    smart = await nova('  Smart   Fit ')
    bluefit = await nova('Bluefit')
    const p = (await db.perfil.get('perfil'))!
    expect(p.academias?.map((a) => [a.nome, a.principal])).toEqual([
      ['Smart Fit', true],
      ['Bluefit', false],
    ])
    expect(p.academiaAtual).toBe(bluefit)
    expect((await db.sessoes.get(antes))?.academiaId).toBeUndefined()
    expect((await ultimasSeriesDaLinha(LEG))[0].cargaKg).toBe(70)
  })

  it('não repete nome, limita a 10 e traz de volta a escondida', async () => {
    smart = await nova('Smart Fit')
    expect(await adicionarAcademia('smart fit')).toEqual({
      erro: 'Você já tem uma academia com esse nome.',
    })
    expect(await esconderAcademia(smart)).toMatch(/pelo menos uma/)
    bluefit = await nova('Bluefit')
    expect(await renomearAcademia(bluefit, 'Smart Fit')).toMatch(/já tem/)
    expect(await renomearAcademia(bluefit, 'Bluefit Centro')).toBeNull()
    await escolherAcademia(smart)
    expect(await esconderAcademia(smart)).toBeNull()
    expect((await db.perfil.get('perfil'))?.academiaAtual).toBe(bluefit)
    expect(await nova('smart fit')).toBe(smart)
    const p = (await db.perfil.get('perfil'))!
    expect(p.academias?.find((a) => a.id === smart)).toMatchObject({
      principal: true,
      apagada: false,
    })
    for (let i = 0; i < 8; i++) await nova(`Academia ${i}`)
    expect(await adicionarAcademia('Mais uma')).toEqual({ erro: 'Você já tem 10 academias.' })
  })
})

describe('carga por academia', () => {
  beforeEach(async () => {
    smart = await nova('Smart Fit')
    bluefit = await nova('Bluefit')
  })

  it('a primeira vez vem sem peso e com as repetições da outra', async () => {
    await escolherAcademia(smart)
    await treinar(somarDias(HOJE, -6), 70, 11)
    await escolherAcademia(bluefit)
    const sessao = await comecarPernas()
    expect(sessao.academiaId).toBe(bluefit)
    expect((await legDe(sessao.id)).map((s) => [s.cargaKg, s.reps])).toEqual([
      [null, 11],
      [null, 11],
      [null, 11],
    ])
    const retrato = await gerarRetrato(diaTodo, AGORA)
    expect(retrato.academia).toEqual({ id: bluefit, nome: 'Bluefit' })
    expect(retrato.academias).toBe(2)
    const leg = retrato.exercicios.find((e) => e.chave === LEG)!
    expect(leg.primeiraVez).toBe(true)
    expect(leg.ultima).toBe('Primeira vez nesta academia. Na Smart Fit: 70\u00a0kg\u00a0×\u00a011.')
    expect(leg.series[0].cargaKg).toBeNull()
  })

  it('cada academia lembra a sua carga; barra e halter valem nas duas', async () => {
    await escolherAcademia(smart)
    await treinar(somarDias(HOJE, -6), 70)
    await escolherAcademia(bluefit)
    await treinar(somarDias(HOJE, -4), 130)
    await escolherAcademia(smart)
    const aqui = await comecarPernas()
    expect((await legDe(aqui.id))[0].cargaKg).toBe(70)
    const troca = await trocarAcademiaDaSessao(aqui.id, bluefit)
    expect((await legDe(aqui.id)).map((s) => s.cargaKg)).toEqual([130, 130, 130])
    expect((await db.perfil.get('perfil'))?.academiaAtual).toBe(bluefit)
    await desfazerAcademia(troca!)
    expect((await legDe(aqui.id)).map((s) => s.cargaKg)).toEqual([70, 70, 70])
    expect((await db.sessoes.get(aqui.id))?.academiaId).toBe(smart)
  })

  it('trocar no meio não mexe nas feitas nem nas que eu editei', async () => {
    await escolherAcademia(smart)
    await treinar(somarDias(HOJE, -6), 70)
    await escolherAcademia(bluefit)
    await treinar(somarDias(HOJE, -4), 130)
    await escolherAcademia(smart)
    const sessao = await comecarPernas()
    const [a, b] = await legDe(sessao.id)
    await marcarSerie(a.id, true)
    await ajustarSerie(b.id, { cargaKg: 80 })
    const antes = (await seriesDaSessao(sessao.id)).filter((s) => s.chave === 'agachamento livre')
    await trocarAcademiaDaSessao(sessao.id, bluefit)
    expect((await legDe(sessao.id)).map((s) => s.cargaKg)).toEqual([70, 80, 130])
    const depois = (await seriesDaSessao(sessao.id)).filter((s) => s.chave === 'agachamento livre')
    expect(depois).toEqual(antes)
  })

  it('meta e recomeço valem só na academia em que foram criados', async () => {
    await db.perfil.update('perfil', { metasCarga: undefined })
    const base = { chave: LEG, nome: 'Leg press', tipo: 'carga' as const, reps: 10, ate: null }
    await salvarMeta({ ...base, alvo: 100, inicio: 50 })
    await salvarMeta({ ...base, alvo: 150, inicio: 50, academiaId: bluefit })
    const metas = async () => metasAtivas((await db.perfil.get('perfil'))?.metasCarga)
    expect(await metas()).toHaveLength(2)
    await escolherAcademia(bluefit)
    await treinar(somarDias(HOJE, -4), 130)
    expect((await metas()).map((m) => m.alvo)).toEqual([100, 150])
    await escolherAcademia(smart)
    await treinar(somarDias(HOJE, -2), 100)
    expect((await metas()).map((m) => m.alvo)).toEqual([150])

    const plano = banco.exercicios.find((e) => e.chave === LEG)!
    await mudarRepeticoes(plano, { min: 12, max: 15 }, 60, smart)
    const aqui = await iniciarSessao(
      banco.treinos[2],
      await db.exercicios.where('treinoId').equals(banco.treinos[2].id).toArray(),
      HOJE,
    )
    expect((await legDe(aqui.id))[0].cargaKg).toBe(60)
    await trocarAcademiaDaSessao(aqui.id, bluefit)
    expect((await legDe(aqui.id))[0].cargaKg).toBe(130)
  })

  it('o peso da placa é de cada academia', async () => {
    await definirUnidade(LEG, { unidade: 'placa', kgPorPlaca: 10 })
    await escolherAcademia(bluefit)
    const id = await treinar(somarDias(HOJE, -4), 130)
    const [s] = await legDe(id)
    await db.series.update(s.id, { placas: 6, cargaKg: null })
    const linha = `${LEG}@${bluefit}`
    await definirUnidade(linha, { unidade: 'placa', kgPorPlaca: 5 })
    expect((await db.series.get(s.id))?.cargaKg).toBe(30)
    await definirUnidade(LEG, { unidade: 'placa', kgPorPlaca: 20 })
    expect((await db.series.get(s.id))?.cargaKg).toBe(30)
  })
})

describe('popup e backup', () => {
  it('a fila cria a sessão na academia do retrato', async () => {
    smart = await nova('Smart Fit')
    bluefit = await nova('Bluefit')
    await escolherAcademia(smart)
    const pernas = banco.treinos[2]
    const leg = banco.exercicios.find((e) => e.chave === LEG)!
    const entrada: EntradaRapida = {
      id: 'a0000000-0000-4000-8000-0000000000f1',
      criadoEm: '2026-12-07T18:41:00-03:00',
      data: HOJE,
      sessaoId: 'a0000000-0000-4000-8000-0000000000f2',
      iniciarSessao: { treinoId: pernas.id, nomeTreino: pernas.nome, academiaId: bluefit },
      exercicioId: leg.id,
      chave: LEG,
      nomeExercicio: leg.nome,
      ordemExercicio: 1,
      ordemSerie: 0,
      cargaKg: 130,
      reps: 10,
    }
    await aplicarPendentes([entrada], AGORA)
    expect((await db.sessoes.get(entrada.sessaoId))?.academiaId).toBe(bluefit)
    const semAcademia = { treinoId: pernas.id, nomeTreino: pernas.nome }
    await db.sessoes.delete(entrada.sessaoId)
    await db.series.clear()
    await aplicarPendentes([{ ...entrada, iniciarSessao: semAcademia }], AGORA)
    expect((await db.sessoes.get(entrada.sessaoId))?.academiaId).toBe(smart)
  })

  it('sem academia cadastrada, o treino e o retrato saem como antes', async () => {
    const sessao = await comecarPernas()
    expect('academiaId' in sessao).toBe(false)
    const retrato = await gerarRetrato(diaTodo, AGORA)
    expect('academia' in retrato).toBe(false)
  })

  it('o backup leva tudo e traz de volta', async () => {
    smart = await nova('Smart Fit')
    bluefit = await nova('Bluefit')
    const id = await treinar(somarDias(HOJE, -2), 130)
    await db.perfil.update('perfil', { cargaPorAcademia: { [LEG]: true } })
    await salvarMeta({
      chave: LEG,
      nome: 'Leg press',
      tipo: 'carga',
      reps: 1,
      ate: null,
      alvo: 200,
      inicio: 50,
      academiaId: bluefit,
    })
    const antes = (await db.perfil.get('perfil'))!
    const backup = JSON.parse(JSON.stringify(await exportarBackup()))
    await apagarTudo()
    await importarBackup(backup)
    const depois = (await db.perfil.get('perfil'))!
    expect(depois.academias).toEqual(antes.academias)
    expect(depois.academiaAtual).toBe(bluefit)
    expect(depois.cargaPorAcademia).toEqual({ [LEG]: true })
    expect(depois.metasCarga?.[0].academiaId).toBe(bluefit)
    expect((await db.sessoes.get(id))?.academiaId).toBe(bluefit)
  })
})
