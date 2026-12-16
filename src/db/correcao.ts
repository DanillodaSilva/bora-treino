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
import { HORA_ESQUECIDO } from '@/dominio/correcao'
import { agora } from '@/dominio/datas'
import { formatoDaSerie } from '@/dominio/formatoSerie'
import type { DataISO, ExercicioPlano, Id, Serie, Sessao } from '@/tipos'

export interface TreinoSalvo {
  sessao: Sessao
  series: Serie[]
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
    .filter((s) => s.id !== exceto && s.status === 'concluida')
    .count()
  return outros > 0
}

export async function salvarCorrecao(treino: TreinoSalvo, esquecido = false): Promise<void> {
  await db.transaction('rw', TABELAS(), async () => {
    const { id } = treino.sessao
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
    await refazerTreinoAberto([...antes, ...series])
  })
}

export async function apagarTreino(id: Id): Promise<TreinoSalvo | null> {
  return db.transaction('rw', TABELAS(), async () => {
    const sessao = await db.sessoes.get(id)
    if (!sessao) return null
    const series = await seriesDaSessao(id)
    await db.series.bulkDelete(series.map((s) => s.id))
    await db.sessoes.delete(id)
    await refazerTreinoAberto(series)
    return { sessao, series }
  })
}

export async function restaurarTreino({ sessao, series }: TreinoSalvo): Promise<void> {
  await db.transaction('rw', TABELAS(), async () => {
    await db.sessoes.put(sessao)
    await db.series.bulkPut(series)
    await refazerTreinoAberto(series)
  })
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
