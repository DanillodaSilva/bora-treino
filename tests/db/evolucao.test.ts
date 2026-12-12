import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { carregarFicha } from '@/db/consultas'
import {
  comecarSemanaLeve,
  desfazerNaFicha,
  encerrarSemanaLeve,
  ignorarEstagnacao,
  marcarMetaApagada,
  mudarRepeticoes,
  salvarMeta,
  trocarNaFicha,
} from '@/db/evolucao'
import { aplicarPendentes, gerarRetrato } from '@/db/registroRapido'
import {
  concluirSessao,
  iniciarSessao,
  marcarSerie,
  pegarItem,
  seriesDaSessao,
  ultimasSeriesDaChave,
} from '@/db/repositorios'
import { definirRelogio, hojeISO, somarDias } from '@/dominio/datas'
import { metasAtivas } from '@/dominio/metas'
import { fichaDoRascunho, rascunhoDeFicha } from '@/importacao/tipos'
import type { EntradaRapida } from '@/nativo/registroRapido'
import type { Perfil, Sessao } from '@/tipos'
import { AGORA, HOJE, montarFicha } from '../registro-rapido/montar'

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
const SUPINO = 'supino reto com barra'
const diaTodo = { ligado: true, modo: 'diaTodo' as const }
const dados = {
  chave: SUPINO,
  nome: 'Supino reto com barra',
  tipo: 'carga' as const,
  alvo: 57.5,
  reps: 10,
  ate: null,
  inicio: 60,
}

beforeEach(async () => {
  definirRelogio('2026-12-07T18:40:00')
  await apagarTudo()
  await db.perfil.put(perfil)
})

const lerPerfil = async () => (await db.perfil.get('perfil'))!

async function comecar() {
  const banco = await montarFicha()
  return { banco, abrir: () => iniciarSessao(banco.treinos[0], banco.planoA, hojeISO()) }
}

async function doSupino(sessao: Sessao) {
  return (await seriesDaSessao(sessao.id)).filter((s) => s.chave === SUPINO)
}

describe('meta de carga no banco', () => {
  it('só grava a data ao concluir, e desmarcar a série desfaz', async () => {
    const { abrir } = await comecar()
    await salvarMeta(dados)
    const sessao = await abrir()
    const [primeira] = await doSupino(sessao)
    await marcarSerie(primeira.id, true)
    expect(metasAtivas((await lerPerfil()).metasCarga)).toHaveLength(1)
    await marcarSerie(primeira.id, false)
    await marcarSerie((await seriesDaSessao(sessao.id)).at(-1)!.id, true)
    await concluirSessao(sessao.id)
    expect(metasAtivas((await lerPerfil()).metasCarga)).toHaveLength(1)
  })

  it('bate a meta ao concluir com a série feita', async () => {
    const { abrir } = await comecar()
    await salvarMeta(dados)
    const sessao = await abrir()
    await marcarSerie((await doSupino(sessao))[0].id, true)
    await concluirSessao(sessao.id)
    expect((await lerPerfil()).metasCarga?.[0].batidaEm).toBe(HOJE)
  })

  it('uma por exercício, até 5 ativas, e apagar deixa a marca', async () => {
    for (let i = 0; i < 5; i++) {
      expect(await salvarMeta({ ...dados, chave: `ex ${i}` })).toBe('salva')
    }
    expect(await salvarMeta({ ...dados, chave: 'ex 5' })).toBe('limite')
    expect(await salvarMeta({ ...dados, chave: 'ex 0', alvo: 90 })).toBe('salva')
    const metas = (await lerPerfil()).metasCarga!
    expect(metas).toHaveLength(5)
    await marcarMetaApagada(metas[0].id, true)
    expect(await salvarMeta({ ...dados, chave: 'ex 5' })).toBe('salva')
    expect((await lerPerfil()).metasCarga).toHaveLength(6)
  })
})

describe('semana leve e recomeço', () => {
  it('a tela, o popup e o retrato mostram a mesma carga', async () => {
    const { banco } = await comecar()
    await comecarSemanaLeve(SUPINO)
    const retrato = await gerarRetrato(diaTodo, AGORA)
    expect(retrato.exercicios[0].series.map((s) => s.cargaKg)).toEqual([50, 50, 50])
    const entrada = {
      id: 'e1',
      criadoEm: '2026-12-07T21:41:00.000Z',
      data: HOJE,
      sessaoId: 'sessao-popup',
      iniciarSessao: { treinoId: banco.treinos[0].id, nomeTreino: 'A' },
      exercicioId: banco.planoA[0].id,
      chave: SUPINO,
      nomeExercicio: 'Supino reto com barra',
      ordemExercicio: 0,
      ordemSerie: 0,
      cargaKg: 50,
      reps: 10,
    } as unknown as EntradaRapida
    await aplicarPendentes([entrada], AGORA)
    const doPopup = (await seriesDaSessao('sessao-popup')).filter((s) => s.chave === SUPINO)
    expect(doPopup.map((s) => [s.cargaKg, s.leve])).toEqual([
      [50, true],
      [50, true],
      [50, true],
    ])
  })

  it('depois da semana leve volta à carga de antes', async () => {
    const { abrir } = await comecar()
    await comecarSemanaLeve(SUPINO)
    const leve = await abrir()
    for (const s of await doSupino(leve)) await marcarSerie(s.id, true)
    await concluirSessao(leve.id)
    expect((await ultimasSeriesDaChave(SUPINO))[0].cargaKg).toBe(57.5)
    definirRelogio(`${somarDias(HOJE, 7)}T18:40:00`)
    const normal = await doSupino(await abrir())
    expect(normal.map((s) => s.cargaKg)).toEqual([57.5, 57.5, 57.5, 57.5])
    expect(normal[0].leve).toBeUndefined()
  })

  it('no treino curto a carga baixa, mas as séries já vêm cortadas', async () => {
    const { banco } = await comecar()
    await comecarSemanaLeve(SUPINO)
    const series = Object.fromEntries(banco.planoA.map((e) => [e.id, 2]))
    const curto = { minutos: 20, series } as Parameters<typeof iniciarSessao>[3]
    const sessao = await iniciarSessao(banco.treinos[0], banco.planoA, HOJE, curto)
    expect((await doSupino(sessao)).map((s) => s.cargaKg)).toEqual([50, 50])
    expect(sessao.encurtada?.seriesOriginais).toBe(15)
    await encerrarSemanaLeve(SUPINO)
    expect((await lerPerfil()).semanasLeves).toEqual([])
  })

  it('mudar as repetições recomeça com a carga nova e dá para desfazer', async () => {
    const { banco } = await comecar()
    const antes = (await db.exercicios.get(banco.planoA[0].id))!
    const antigos = await mudarRepeticoes(antes, { min: 6, max: 8 }, 70)
    const retrato = await gerarRetrato(diaTodo, AGORA)
    expect(retrato.exercicios[0].series[0]).toMatchObject({ cargaKg: 70, reps: 8 })
    const completa = (await carregarFicha(banco.treinos[0].fichaId))!
    const salva = fichaDoRascunho(rascunhoDeFicha(completa), completa.ficha, 'manual')
    expect(salva.exercicios[0].recomecarCom).toEqual({ valor: 70, desde: HOJE })
    const planos = (await db.exercicios.bulkGet(banco.planoA.map((e) => e.id))).map((p) => p!)
    const sessao = await iniciarSessao(banco.treinos[0], planos, HOJE)
    expect((await doSupino(sessao))[0]).toMatchObject({ cargaKg: 70, reps: 8 })
    await desfazerNaFicha(antigos)
    const voltou = await db.exercicios.get(antes.id)
    expect(voltou).toMatchObject({ repsMin: antes.repsMin, repsMax: antes.repsMax })
    expect(voltou?.recomecarCom).toBeUndefined()
  })

  it('se já treinou hoje, o recomeço começa amanhã', async () => {
    const { banco, abrir } = await comecar()
    await abrir()
    await mudarRepeticoes((await db.exercicios.get(banco.planoA[0].id))!, { min: 6, max: 8 }, 70)
    expect((await db.exercicios.get(banco.planoA[0].id))?.recomecarCom?.desde).toBe('2026-12-08')
  })

  it('trocar na ficha muda só aquele exercício e dá para desfazer', async () => {
    const { banco } = await comecar()
    const antigos = await trocarNaFicha(SUPINO, 'Supino reto com halteres')
    expect((await db.exercicios.get(banco.planoA[0].id))?.chave).toBe('supino reto com halteres')
    expect((await db.exercicios.get(banco.planoA[1].id))?.chave).toBe(banco.planoA[1].chave)
    await desfazerNaFicha(antigos)
    expect((await db.exercicios.get(banco.planoA[0].id))?.chave).toBe(SUPINO)
  })
})

describe('temporada e backup', () => {
  it('só entrega o item de treino para quem treinou os dias', async () => {
    definirRelogio('2027-01-10T10:00:00')
    const dia = (i: number) => ({
      id: `n${i}`,
      data: somarDias('2026-12-10', i),
      treinoId: null,
      nomeTreino: 'Treino',
      tipo: 'checkin' as const,
      status: 'concluida' as const,
      inicio: '2026-12-10T10:00:00.000Z',
      fim: null,
      sensacao: null,
      notas: null,
    })
    await db.sessoes.bulkAdd([0, 1, 2, 3, 4, 5, 6].map(dia))
    await pegarItem('gorro-noel')
    expect((await lerPerfil()).compras).toBeUndefined()
    await db.sessoes.add(dia(7))
    await pegarItem('gorro-noel')
    expect((await lerPerfil()).compras).toEqual(['gorro-noel'])
    await pegarItem('cachecol')
    expect((await lerPerfil()).compras).toEqual(['gorro-noel'])
  })

  it('os campos novos vão e voltam iguais', async () => {
    const { banco, abrir } = await comecar()
    await salvarMeta({ ...dados, ate: '2027-06-30' })
    await comecarSemanaLeve(SUPINO)
    await ignorarEstagnacao('remada baixa', HOJE)
    await abrir()
    await mudarRepeticoes((await db.exercicios.get(banco.planoA[0].id))!, { min: 6, max: 8 }, 70)
    const antes = JSON.parse(JSON.stringify(await exportarBackup()))
    await apagarTudo()
    await importarBackup(antes)
    const depois = JSON.parse(JSON.stringify(await exportarBackup()))
    const limpar = (b: unknown) =>
      JSON.parse(
        JSON.stringify(b, (k, v) => (k === 'atualizadoEm' || k === 'exportadoEm' ? undefined : v)),
      )
    expect(limpar(depois)).toEqual(limpar(antes))
    const p = await lerPerfil()
    expect(p.metasCarga?.[0].ate).toBe('2027-06-30')
    expect(p.estagnacaoIgnorada).toEqual({ 'remada baixa': HOJE })
    expect((await db.series.toArray()).some((s) => s.leve)).toBe(true)
  })
})
