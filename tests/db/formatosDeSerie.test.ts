import { beforeEach, describe, expect, it } from 'vitest'
import { db, novoId } from '@/db/banco'
import { apagarTudo, exportarBackup, importarBackup } from '@/db/backup'
import { diferencaDasAntigas, salvarComoRegistrar } from '@/db/comoRegistrar'
import { aplicarPendentes } from '@/db/registroRapido'
import {
  adicionarExercicioNaSessao,
  adicionarSerie,
  apagarPesagem,
  concluirSessao,
  iniciarSessao,
  ajustarSerie,
  marcarSerie,
  obterPerfil,
  salvarFichaCompleta,
  salvarPesagem,
  seriesDaSessao,
  trocarExercicio,
} from '@/db/repositorios'
import type { EscolhaRegistro } from '@/dominio/comoRegistrar'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import type { EntradaRapida } from '@/nativo/registroRapido'
import type { ExercicioPlano, Perfil, Treino } from '@/tipos'

const perfil: Perfil = {
  id: 'perfil',
  nome: 'Danillo',
  nascimento: null,
  alturaCm: 177,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 4,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-12-01T10:00:00.000Z',
}

const treino: Treino = { id: 't', fichaId: 'f', letra: 'A', nome: 'Corpo', dias: [1], ordem: 0 }

function plano(nome: string, extra: Partial<ExercicioPlano> = {}): ExercicioPlano {
  return {
    id: `ex-${normalizarNome(nome)}`,
    treinoId: 't',
    ordem: 0,
    nome,
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    series: 3,
    repsMin: 6,
    repsMax: 8,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: null,
    incrementoKg: 2.5,
    observacao: null,
    ...extra,
  }
}

async function salvarFicha(exercicios: ExercicioPlano[]) {
  await salvarFichaCompleta(
    {
      id: 'f',
      nome: 'Ficha',
      inicio: '2026-12-01',
      ativa: true,
      origem: 'manual',
      observacoes: null,
      criadaEm: '2026-12-01T10:00:00.000Z',
    },
    [treino],
    exercicios,
  )
}

function pesar(data: string, pesoKg: number) {
  return salvarPesagem({ id: novoId(), data, pesoKg, cinturaCm: null, nota: null })
}

async function treinar(
  exercicios: ExercicioPlano[],
  data: string,
  cargaKg: number | null,
  reps = 8,
) {
  const sessao = await iniciarSessao(treino, exercicios, data)
  for (const s of await seriesDaSessao(sessao.id)) {
    await db.series.update(s.id, { cargaKg, reps })
    await marcarSerie(s.id, true)
  }
  await concluirSessao(sessao.id)
  return sessao
}

const corpo = { unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo: 100 }
const kg = { unidade: 'kg' as const, kgPorPlaca: null }
const escolha = (e: Partial<EscolhaRegistro>): EscolhaRegistro => ({
  tempo: false,
  config: corpo,
  pesoHojeKg: null,
  antigas: null,
  repsEramSegundos: false,
  ...e,
})

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put(perfil)
})

describe('peso do corpo na sessão', () => {
  it('exercício novo do catálogo liga sozinho, com a parte da tabela', async () => {
    await salvarFicha([plano('Flexão de braço'), plano('Supino reto com barra', { ordem: 1 })])
    expect((await obterPerfil())?.unidades).toEqual({
      'flexao de braco': { unidade: 'corpo', kgPorPlaca: null, pctCorpo: 65 },
    })
  })

  it('exercício com histórico não muda sozinho', async () => {
    await db.perfil.put(perfil)
    const barra = plano('Barra fixa')
    await db.exercicios.put(barra)
    await treinar([barra], '2026-12-01', null)
    await salvarFicha([barra])
    expect((await obterPerfil())?.unidades).toBeUndefined()
  })

  it('a pesagem nova muda as pendentes ao marcar, não as feitas', async () => {
    await pesar('2026-12-01', 80)
    const barra = plano('Barra fixa')
    await salvarFicha([barra])
    const sessao = await iniciarSessao(treino, [barra], '2026-12-09')
    const [a, b] = await seriesDaSessao(sessao.id)
    expect(a).toMatchObject({ corpoKg: 80, ajusteKg: 0, cargaKg: 80, reps: 8 })
    await marcarSerie(a.id, true)
    await pesar('2026-12-09', 84)
    await marcarSerie(b.id, true)
    expect(await db.series.get(a.id)).toMatchObject({ corpoKg: 80, cargaKg: 80 })
    expect(await db.series.get(b.id)).toMatchObject({ corpoKg: 84, cargaKg: 84 })
    await marcarSerie(a.id, true)
    expect((await db.series.get(a.id))?.corpoKg).toBe(80)
  })

  it('o lastro da primeira série passa para as seguintes, menos a ajustada à mão', async () => {
    await pesar('2026-12-01', 80)
    const barra = plano('Barra fixa')
    await salvarFicha([barra])
    const sessao = await iniciarSessao(treino, [barra], '2026-12-09')
    const [a, b, c] = await seriesDaSessao(sessao.id)
    await db.series.update(a.id, { ajusteKg: 10, cargaKg: 90 })
    await ajustarSerie(c.id, { ajusteKg: -20, cargaKg: 60 })
    await marcarSerie(a.id, true)
    expect(await db.series.get(b.id)).toMatchObject({ ajusteKg: 10, cargaKg: 90 })
    expect(await db.series.get(c.id)).toMatchObject({ ajusteKg: -20, cargaKg: 60 })
  })

  it('sem pesagem a série existe, sem carga', async () => {
    const barra = plano('Barra fixa')
    await salvarFicha([barra])
    const sessao = await iniciarSessao(treino, [barra], '2026-12-09')
    const [a] = await seriesDaSessao(sessao.id)
    expect(a).toMatchObject({ corpoKg: null, ajusteKg: 0, cargaKg: null })
  })

  it('trocar de kg para o corpo muda só as pendentes', async () => {
    await pesar('2026-12-01', 80)
    const supino = plano('Supino reto com barra', { cargaInicialKg: 40, conjunto: 'x' })
    await salvarFicha([supino])
    const sessao = await iniciarSessao(treino, [supino], '2026-12-09')
    const [a, b] = await seriesDaSessao(sessao.id)
    await marcarSerie(a.id, true)
    await trocarExercicio(sessao.id, 0, 'Flexão de braço')
    expect(await db.series.get(a.id)).toMatchObject({ chave: supino.chave, cargaKg: 40 })
    const trocada = await db.series.get(b.id)
    expect(trocada).toMatchObject({ corpoKg: 52, ajusteKg: 0, cargaKg: 52, conjunto: 'x' })
    await trocarExercicio(sessao.id, 0, 'Supino máquina')
    expect(await db.series.get(b.id)).not.toHaveProperty('ajusteKg')
  })
})

describe('tempo, conjunto e quedas na sessão', () => {
  it('a série por tempo nasce com o alvo e sem repetições', async () => {
    const prancha = plano('Prancha', {
      tipo: 'tempo',
      segMin: 30,
      segMax: 45,
      repsMin: null,
      repsMax: null,
      conjunto: 'x',
    })
    await salvarFicha([prancha])
    const sessao = await iniciarSessao(treino, [prancha], '2026-12-09')
    const [a] = await seriesDaSessao(sessao.id)
    expect(a).toMatchObject({ segundos: 45, reps: null, cargaKg: null, conjunto: 'x' })
    expect((await obterPerfil())?.unidades).toBeUndefined()
  })

  it('adicionar a prancha do catálogo começa em tempo', async () => {
    await salvarFicha([])
    const sessao = await iniciarSessao(treino, [], '2026-12-09')
    const [a] = await adicionarExercicioNaSessao(sessao.id, 'Prancha lateral')
    expect(a).toMatchObject({ segundos: 30, reps: null })
  })

  it('a série nova copia o formato e deixa as quedas de fora', async () => {
    const supino = plano('Supino reto com barra', { cargaInicialKg: 60, conjunto: 'x' })
    await salvarFicha([supino])
    const sessao = await iniciarSessao(treino, [supino], '2026-12-09')
    const base = (await seriesDaSessao(sessao.id))[2]
    await db.series.update(base.id, { quedas: [{ cargaKg: 47.5, reps: 8 }] })
    const nova = await adicionarSerie(sessao.id, (await db.series.get(base.id))!)
    expect(nova).toMatchObject({ cargaKg: 60, conjunto: 'x', ordem: 3 })
    expect(nova.quedas).toBeUndefined()
  })

  it('o treino curto cria menos séries e guarda o total original', async () => {
    const a = plano('Supino reto com barra')
    const b = plano('Remada baixa', { ordem: 1 })
    await salvarFicha([a, b])
    const sessao = await iniciarSessao(treino, [a, b], '2026-12-09', {
      minutos: 20,
      series: { [a.id]: 2, [b.id]: 0 },
    })
    expect(sessao.encurtada).toEqual({ minutos: 20, seriesOriginais: 6 })
    expect((await seriesDaSessao(sessao.id)).map((s) => s.chave)).toEqual([a.chave, a.chave])
    expect((await db.exercicios.get(a.id))?.series).toBe(3)
  })
})

describe('como registrar', () => {
  const barra = plano('Barra fixa')

  async function comHistorico(cargaKg: number | null) {
    await db.fichas.clear()
    await db.exercicios.put(barra)
    await pesar('2026-12-02', 80)
    await pesar('2026-12-08', 84)
    await treinar([barra], '2026-12-03', cargaKg)
    await treinar([barra], '2026-12-09', cargaKg)
  }

  it('sem marcar a caixa, nenhuma série antiga muda', async () => {
    await comHistorico(10)
    const antes = await db.series.toArray()
    await salvarComoRegistrar(barra.chave, escolha({}))
    expect(await db.series.toArray()).toEqual(antes)
    expect((await obterPerfil())?.unidades?.[barra.chave]).toEqual(corpo)
  })

  it('com a caixa marcada, cada série usa a pesagem do dia dela', async () => {
    await comHistorico(10)
    const comLastro = escolha({ antigas: 'lastro' })
    const diferenca = await diferencaDasAntigas(barra.chave, comLastro)
    expect(diferenca.volumeKg).toBe(3 * 8 * 80 + 3 * 8 * 84)
    await salvarComoRegistrar(barra.chave, comLastro)
    const cargas = (await db.series.toArray()).map((s) => s.cargaKg).sort()
    expect(cargas).toEqual([90, 90, 90, 94, 94, 94])
  })

  it('quando a carga anotada era o próprio peso, o ajuste fica em zero', async () => {
    await comHistorico(80)
    await salvarComoRegistrar(barra.chave, escolha({ antigas: 'peso' }))
    expect((await db.series.toArray()).every((s) => s.ajusteKg === 0)).toBe(true)
  })

  it('sem pesagem, o peso digitado vira uma pesagem', async () => {
    await db.exercicios.put(barra)
    await salvarComoRegistrar(barra.chave, escolha({ pesoHojeKg: 82.4 }))
    expect((await db.pesagens.toArray()).map((p) => p.pesoKg)).toEqual([82.4])
  })

  it('voltar para kg deixa as feitas e usa o lastro nas pendentes', async () => {
    await pesar('2026-12-01', 80)
    await salvarFicha([barra])
    const sessao = await iniciarSessao(treino, [barra], '2026-12-09')
    const [a, b, c] = await seriesDaSessao(sessao.id)
    await marcarSerie(a.id, true)
    await db.series.update(b.id, { ajusteKg: 5, cargaKg: 85 })
    await salvarComoRegistrar(barra.chave, escolha({ config: kg }))
    expect(await db.series.get(a.id)).toMatchObject({ ajusteKg: 0, cargaKg: 80 })
    expect(await db.series.get(b.id)).toMatchObject({ ajusteKg: null, cargaKg: 5 })
    expect(await db.series.get(c.id)).toMatchObject({ ajusteKg: null, cargaKg: null })
  })

  it('prancha em repetições vira segundos só com a caixa marcada', async () => {
    const prancha = plano('Prancha', { repsMin: 30, repsMax: 40 })
    await db.exercicios.put(prancha)
    await treinar([prancha], '2026-12-03', null, 40)
    const aberta = await iniciarSessao(treino, [prancha], '2026-12-09')
    const feitas = () => db.series.filter((s) => s.feita).toArray()
    await salvarComoRegistrar(prancha.chave, escolha({ tempo: true, config: kg }))
    expect((await feitas()).every((s) => s.reps === 40 && !s.segundos)).toBe(true)
    expect(await db.exercicios.get(prancha.id)).toMatchObject({ tipo: 'tempo', segMax: 45 })
    expect((await seriesDaSessao(aberta.id))[0]).toMatchObject({ segundos: 45, reps: null })

    const marcada = escolha({ tempo: true, config: kg, repsEramSegundos: true })
    await salvarComoRegistrar(prancha.chave, marcada)
    expect((await feitas()).every((s) => s.segundos === 40 && s.reps === null)).toBe(true)
  })
})

describe('fila do popup', () => {
  const entrada = (e: Partial<EntradaRapida>): EntradaRapida => ({
    id: novoId(),
    criadoEm: '2026-12-09T18:00:00-03:00',
    data: '2026-12-09',
    sessaoId: 's-popup',
    iniciarSessao: null,
    exercicioId: null,
    chave: 'barra fixa',
    nomeExercicio: 'Barra fixa',
    ordemExercicio: 0,
    ordemSerie: 0,
    cargaKg: 0,
    reps: 8,
    ...e,
  })
  const agora = new Date('2026-12-09T18:10:00-03:00')

  it('peso do corpo usa o ajuste e a pesagem da data', async () => {
    await pesar('2026-12-09', 82.4)
    await pesar('2026-12-10', 90)
    await aplicarPendentes([entrada({ unidade: 'corpo', cargaKg: -20 })], agora)
    const [s] = await db.series.toArray()
    expect(s).toMatchObject({ corpoKg: 82.5, ajusteKg: -20, cargaKg: 62.5, reps: 8 })
  })

  it('série por tempo grava segundos e nenhuma repetição', async () => {
    const prancha = { chave: 'prancha', nomeExercicio: 'Prancha', segundos: 50 }
    await aplicarPendentes([entrada(prancha)], agora)
    const [s] = await db.series.toArray()
    expect(s).toMatchObject({ segundos: 50, reps: null, cargaKg: null })
  })

  it('entrada antiga em kg continua igual', async () => {
    await aplicarPendentes(
      [entrada({ cargaKg: 12.5, chave: 'rosca', nomeExercicio: 'Rosca' })],
      agora,
    )
    const [s] = await db.series.toArray()
    expect(s).toMatchObject({ cargaKg: 12.5, placas: null, reps: 8 })
    expect(s).not.toHaveProperty('ajusteKg')
  })
})

describe('casos de borda', () => {
  it('apagar a pesagem depois não mexe nas séries já feitas', async () => {
    await pesar('2026-12-01', 80)
    const barra = plano('Barra fixa')
    await db.perfil.update('perfil', { unidades: { [barra.chave]: corpo } })
    const sessao = await iniciarSessao(treino, [barra], '2026-12-09')
    const [s] = await seriesDaSessao(sessao.id)
    await marcarSerie(s.id, true)
    const { id } = (await db.pesagens.toArray())[0]
    await apagarPesagem(id)
    expect(await db.series.get(s.id)).toMatchObject({ feita: true, corpoKg: 80, cargaKg: 80 })
  })

  it('backup da 1.7 abre na 1.8 sem converter nada', async () => {
    await salvarFicha([plano('Barra fixa')])
    await treinar([plano('Barra fixa')], '2026-12-02', 10)
    await db.series.toCollection().modify({ cargaKg: 10 })
    const antigo = JSON.parse(JSON.stringify(await exportarBackup()))
    const novos = ['corpoKg', 'ajusteKg', 'segundos', 'quedas', 'conjunto']
    for (const s of antigo.series) for (const campo of novos) delete s[campo]
    for (const e of antigo.exercicios) for (const c of ['conjunto', 'tipo']) delete e[c]
    for (const s of antigo.sessoes) delete s.encurtada
    delete antigo.perfil.unidades
    await apagarTudo()
    await importarBackup(antigo)
    const series = await db.series.toArray()
    expect(series).toHaveLength(3)
    for (const s of series) {
      expect(s).toMatchObject({ cargaKg: 10, reps: 8 })
      for (const campo of novos) expect(s).not.toHaveProperty(campo)
    }
    expect((await obterPerfil())?.unidades ?? {}).toEqual({})
  })
})

describe('backup', () => {
  it('vai e volta idêntico com todos os campos novos', async () => {
    await pesar('2026-12-01', 80)
    const barra = plano('Barra fixa', { conjunto: 'x' })
    const prancha = plano('Prancha', {
      ordem: 1,
      tipo: 'tempo',
      segMin: 30,
      segMax: 45,
      conjunto: 'x',
    })
    await salvarFicha([barra, prancha])
    await iniciarSessao(treino, [barra, prancha], '2026-12-09', { minutos: 30, series: {} })
    const [s] = await db.series.where('chave').equals(barra.chave).toArray()
    await db.series.update(s.id, {
      quedas: [{ cargaKg: 70, placas: null, ajusteKg: -10, reps: 6 }],
    })
    await db.perfil.update('perfil', { corpoIgnorados: ['flexao de braco'] })
    const antes = JSON.parse(JSON.stringify(await exportarBackup()))
    await importarBackup(antes)
    const depois = JSON.parse(JSON.stringify(await exportarBackup()))
    const semCarimbo = (d: unknown) =>
      JSON.parse(
        JSON.stringify(d, (k, v) => (/^(atualizadoEm|exportadoEm)$/.test(k) ? undefined : v)),
      )
    expect(semCarimbo(depois)).toEqual(semCarimbo(antes))
  })
})
