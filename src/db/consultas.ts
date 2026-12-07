import { useLiveQuery } from 'dexie-react-hooks'
import type { ExercicioPlano, Ficha, Perfil, Pesagem, Serie, Sessao, Treino } from '@/tipos'
import { db } from './banco'
import { fichaAtiva, seriesAnterioresDaChave, ultimasSeriesDaChave } from './repositorios'

export function usePerfil(): Perfil | null | undefined {
  return useLiveQuery(async () => (await db.perfil.get('perfil')) ?? null, [])
}

export interface FichaCompleta {
  ficha: Ficha
  treinos: Treino[]
  exercicios: Record<string, ExercicioPlano[]>
}

export function useFichaAtiva(): FichaCompleta | null | undefined {
  return useLiveQuery(async () => {
    const ficha = await fichaAtiva()
    if (!ficha) return null
    const treinos = (await db.treinos.where('fichaId').equals(ficha.id).toArray()).sort(
      (a, b) => a.ordem - b.ordem,
    )
    const lista = await db.exercicios
      .where('treinoId')
      .anyOf(treinos.map((t) => t.id))
      .toArray()
    const exercicios: Record<string, ExercicioPlano[]> = {}
    for (const t of treinos) exercicios[t.id] = []
    for (const e of lista) exercicios[e.treinoId]?.push(e)
    for (const id in exercicios) exercicios[id].sort((a, b) => a.ordem - b.ordem)
    return { ficha, treinos, exercicios }
  }, [])
}

export interface Historico {
  sessoes: Sessao[]
  series: Serie[]
}

export function useHistorico(): Historico | undefined {
  return useLiveQuery(async () => {
    const sessoes = await db.sessoes.where('status').anyOf('concluida', 'em_andamento').toArray()
    const ids = sessoes.filter((s) => s.tipo === 'completa').map((s) => s.id)
    const series = ids.length ? await db.series.where('sessaoId').anyOf(ids).toArray() : []
    return { sessoes, series }
  }, [])
}

export function useSessao(id: string | undefined) {
  return useLiveQuery(async () => {
    if (!id) return null
    const sessao = await db.sessoes.get(id)
    if (!sessao) return null
    const series = await db.series.where('sessaoId').equals(id).toArray()
    const exercicios = sessao.treinoId
      ? await db.exercicios.where('treinoId').equals(sessao.treinoId).toArray()
      : []
    return { sessao, series, exercicios }
  }, [id])
}

export function useUltimaPesagem(): Pesagem | null | undefined {
  return useLiveQuery(async () => (await db.pesagens.orderBy('data').last()) ?? null, [])
}

export interface HistoricoChave {
  ultima: Serie[]
  anteriores: Serie[]
}

export function useHistoricoChaves(
  sessaoId: string | undefined,
  chaves: string[],
): Record<string, HistoricoChave> | undefined {
  const lista = [...new Set(chaves)].sort().join('|')
  return useLiveQuery(async () => {
    if (!sessaoId) return {}
    const resultado: Record<string, HistoricoChave> = {}
    for (const chave of lista ? lista.split('|') : []) {
      resultado[chave] = {
        ultima: await ultimasSeriesDaChave(chave, sessaoId),
        anteriores: await seriesAnterioresDaChave(chave, sessaoId),
      }
    }
    return resultado
  }, [sessaoId, lista])
}

export function usePesagens(): Pesagem[] | undefined {
  return useLiveQuery(() => db.pesagens.orderBy('data').toArray(), [])
}

export function useFichas(): Ficha[] | undefined {
  return useLiveQuery(async () => {
    const fichas = await db.fichas.toArray()
    return fichas.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
  }, [])
}
