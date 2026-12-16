import { academiaParaTreinar } from '@/db/academias'
import { db, novoId } from '@/db/banco'
import {
  exerciciosDoTreino,
  ligarPesoDoCorpo,
  montarSeriesDoPlano,
  obterPerfil,
  refazerPendentes,
  seriesDaSessao,
  sessaoEmAndamento,
  trazerTrocaParaODia,
} from '@/db/repositorios'
import { soCardio } from '@/dominio/cardio'
import { HORA_ESQUECIDO } from '@/dominio/correcao'
import { agora, hojeISO } from '@/dominio/datas'
import { formatoDaSerie } from '@/dominio/formatoSerie'
import { metaDaAcademia } from '@/dominio/linhaDeCarga'
import { serieBateMeta } from '@/dominio/metas'
import type { DataISO, ExercicioPlano, Id, MetaCarga, Perfil, Serie, Sessao } from '@/tipos'

export interface TreinoSalvo {
  sessao: Sessao
  series: Serie[]
}

interface TreinoApagado extends TreinoSalvo {
  metas: MetaCarga[]
}

const TABELAS = () => [db.sessoes, db.series, db.perfil, db.pesagens, db.exercicios]

export async function abrirCorrecao(
  id: Id,
): Promise<(TreinoSalvo & { exercicios: ExercicioPlano[] }) | null> {
  const sessao = await db.sessoes.get(id)
  if (sessao?.status !== 'concluida') return null
  return {
    sessao,
    series: await seriesDaSessao(id),
    exercicios: sessao.treinoId ? await exerciciosDoTreino(sessao.treinoId) : [],
  }
}

export async function prepararEsquecido(
  data: DataISO,
  treinoId: Id | null,
): Promise<(TreinoSalvo & { exercicios: ExercicioPlano[] }) | null> {
  const treino = treinoId ? await db.treinos.get(treinoId) : null
  if (treino === undefined) return null
  const exercicios = treino ? await exerciciosDoTreino(treino.id) : []
  const inicio = new Date(`${data}T${HORA_ESQUECIDO}`).toISOString()
  const academiaId = (await academiaParaTreinar())?.id
  const sessao: Sessao = {
    id: novoId(),
    data,
    treinoId: treino?.id ?? null,
    nomeTreino: treino?.nome ?? 'Treino livre',
    tipo: 'completa',
    status: 'concluida',
    inicio,
    fim: inicio,
    sensacao: null,
    notas: null,
    ...(academiaId && { academiaId }),
  }
  return { sessao, series: await seriesPreparadas(sessao, exercicios), exercicios }
}

export async function seriesPreparadas(
  sessao: Sessao,
  exercicios: ExercicioPlano[],
): Promise<Serie[]> {
  return montarSeriesDoPlano(
    sessao.id,
    exercicios,
    sessao.data,
    false,
    sessao.academiaId ?? null,
    sessao,
  )
}

export async function temOutroTreino(data: DataISO, exceto: Id): Promise<boolean> {
  const outros = await db.sessoes
    .where('data')
    .equals(data)
    .filter((s) => s.id !== exceto && s.status === 'concluida' && !soCardio(s))
    .count()
  return outros > 0
}

export async function salvarCorrecao(treino: TreinoSalvo, esquecido = false): Promise<void> {
  await db.transaction('rw', TABELAS(), async () => {
    const { id } = treino.sessao
    const guardada = await db.sessoes.get(id)
    const antes = await seriesDaSessao(id)
    const guardadas = new Map(antes.map((s) => [s.id, s]))
    const quando = treino.sessao.fim ?? treino.sessao.inicio
    const series = treino.series.map((s) => ({
      ...s,
      feitaEm: s.feita ? (s.feitaEm ?? quando) : null,
    }))
    const novas = series.filter((s) => !guardadas.has(s.id))
    const ficam = new Set(series.map((s) => s.id))
    await ligarPesoDoCorpo(
      novas.filter((s) => formatoDaSerie(s) === 'corpo').map((s) => s.nomeExercicio),
    )
    await db.sessoes.put({
      ...treino.sessao,
      tipo: series.some((s) => s.feita) ? 'completa' : 'checkin',
      ...(!esquecido && { corrigidaEm: agora().toISOString() }),
    })
    if (esquecido) await trazerTrocaParaODia(treino.sessao.treinoId, treino.sessao.data)
    await db.series.bulkDelete(antes.filter((s) => !ficam.has(s.id)).map((s) => s.id))
    await db.series.bulkPut(
      series.filter((s) => JSON.stringify(s) !== JSON.stringify(guardadas.get(s.id))),
    )
    await reverMetas(guardada ? { sessao: guardada, series: antes } : null, {
      sessao: treino.sessao,
      series,
    })
    await refazerTreinoAberto([...antes, ...series])
  })
}

export async function apagarTreino(id: Id): Promise<TreinoApagado | null> {
  return db.transaction('rw', TABELAS(), async () => {
    const sessao = await db.sessoes.get(id)
    if (!sessao) return null
    const series = await seriesDaSessao(id)
    await db.series.bulkDelete(series.map((s) => s.id))
    await db.sessoes.delete(id)
    const metas = await reverMetas({ sessao, series }, null)
    await refazerTreinoAberto(series)
    return { sessao, series, metas }
  })
}

export async function restaurarTreino({ sessao, series, metas }: TreinoApagado): Promise<void> {
  await db.transaction('rw', TABELAS(), async () => {
    await db.sessoes.put(sessao)
    await db.series.bulkPut(series)
    await gravarBatidas(new Map(metas.map((m) => [m.id, m.batidaEm])))
    await refazerTreinoAberto(series)
  })
}

async function reverMetas(
  antes: TreinoSalvo | null,
  depois: TreinoSalvo | null,
): Promise<MetaCarga[]> {
  const perfil = await obterPerfil()
  const mudancas = new Map<Id, DataISO | null>()
  const bateu = (meta: MetaCarga, treino: TreinoSalvo | null) =>
    !!treino &&
    metaDaAcademia(perfil, meta, treino.sessao.academiaId) &&
    treino.series.some((s) => s.chave === meta.chave && serieBateMeta(s, meta))
  for (const meta of perfil?.metasCarga ?? []) {
    if (meta.apagada) continue
    const [batia, bate] = [bateu(meta, antes), bateu(meta, depois)]
    const dia = depois?.sessao.data ?? null
    const eraDeste = batia && antes?.sessao.data === meta.batidaEm
    if (eraDeste && !(bate && dia === meta.batidaEm)) {
      mudancas.set(meta.id, await primeiraBatida(perfil, meta, depois?.sessao.id))
    } else if (bate && !batia && dia && (!meta.batidaEm || dia < meta.batidaEm)) {
      mudancas.set(meta.id, dia)
    }
  }
  return gravarBatidas(mudancas)
}

async function primeiraBatida(
  perfil: Perfil | undefined,
  meta: MetaCarga,
  corrigido?: Id,
): Promise<DataISO | null> {
  const series = await db.series.where('chave').equals(meta.chave).toArray()
  const ids = new Set(series.filter((s) => serieBateMeta(s, meta)).map((s) => s.sessaoId))
  const desde = hojeISO(new Date(meta.criadaEm))
  const datas = (await db.sessoes.bulkGet([...ids])).flatMap((s) =>
    s?.status === 'concluida' &&
    metaDaAcademia(perfil, meta, s.academiaId) &&
    (s.data >= desde || s.id === corrigido)
      ? [s.data]
      : [],
  )
  return datas.sort()[0] ?? null
}

async function gravarBatidas(batidas: Map<Id, DataISO | null>): Promise<MetaCarga[]> {
  const metas = (await obterPerfil())?.metasCarga ?? []
  const mudam = metas.filter(
    (m) => !m.apagada && batidas.has(m.id) && batidas.get(m.id) !== m.batidaEm,
  )
  if (!mudam.length) return []
  const atualizadaEm = agora().toISOString()
  await db.perfil.update('perfil', {
    metasCarga: metas.map((m) =>
      mudam.includes(m) ? { ...m, batidaEm: batidas.get(m.id) ?? null, atualizadaEm } : m,
    ),
  })
  return mudam
}

async function refazerTreinoAberto(mexidas: Serie[]): Promise<void> {
  const aberto = await sessaoEmAndamento()
  const perfil = await obterPerfil()
  if (!aberto || !perfil) return
  const chaves = new Set(mexidas.map((s) => s.chave))
  const comecados = new Set(
    (await seriesDaSessao(aberto.id)).filter((s) => s.feita).map((s) => s.ordemExercicio),
  )
  const { pendentes, novos } = await refazerPendentes(
    perfil,
    aberto,
    aberto.academiaId ?? null,
    (chave) => chaves.has(chave),
  )
  const livres = new Set(pendentes.filter((s) => !comecados.has(s.ordemExercicio)).map((s) => s.id))
  for (const [id, valores] of novos) if (livres.has(id)) await db.series.update(id, valores)
}
