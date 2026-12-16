import { liveQuery } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, useSyncExternalStore } from 'react'
import type {
  ExercicioPlano,
  Ficha,
  PassosDia,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  TipoCardio,
  Treino,
} from '@/tipos'
import { db } from './banco'
import { empacotar, lerPacote } from './pacotes'
import { comLinhas } from '@/dominio/linhaDeCarga'
import {
  fichaAtiva,
  seriesAnterioresDaLinha,
  textoDaPrimeiraVez,
  ultimasSeriesDaLinha,
} from './repositorios'

export function useEstadoSync() {
  return useLiveQuery(async () => (await db.sync.get('estado')) ?? null, [])
}

export function usePerfil(): Perfil | null | undefined {
  return useLiveQuery(async () => (await db.perfil.get('perfil')) ?? null, [])
}

export function useUltimoTipoCardio(): TipoCardio | undefined {
  return useLiveQuery(async () => {
    const ultima = await db.sessoes
      .orderBy('data')
      .reverse()
      .filter((s) => !!s.cardios?.length)
      .first()
    return ultima?.cardios?.at(-1)?.tipo
  }, [])
}

export interface FichaCompleta {
  ficha: Ficha
  treinos: Treino[]
  exercicios: Record<string, ExercicioPlano[]>
}

async function completar(ficha: Ficha): Promise<FichaCompleta> {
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
}

export async function carregarFicha(id: string): Promise<FichaCompleta | null> {
  const ficha = await db.fichas.get(id)
  return ficha ? completar(ficha) : null
}

export function useFichaAtiva(): FichaCompleta | null | undefined {
  return useLiveQuery(async () => {
    const ficha = await fichaAtiva()
    return ficha ? completar(ficha) : null
  }, [])
}

export interface Historico {
  sessoes: Sessao[]
  series: (Serie & { linha?: string })[]
}

let ultimoHistorico: { assinatura: string; valor: Historico } | null = null

async function lerHistorico(): Promise<Historico> {
  const sessoes = await db.sessoes.where('status').anyOf('concluida', 'em_andamento').toArray()
  const ids = sessoes
    .filter((s) => s.tipo === 'completa')
    .map((s) => s.id)
    .sort()
  const pacotes = await db.pacotes.bulkGet(ids)
  const faltam = ids.filter((_, i) => !pacotes[i])
  const cruas = faltam.length ? await db.series.where('sessaoId').anyOf(faltam).toArray() : []
  const concluidas = new Set(sessoes.filter((s) => s.status === 'concluida').map((s) => s.id))
  const paraEmpacotar = faltam.filter((id) => concluidas.has(id))
  if (paraEmpacotar.length) setTimeout(() => void empacotar(paraEmpacotar), 0)

  const perfil = await db.perfil.get('perfil')
  const linhas = perfil?.academias?.length
    ? JSON.stringify([perfil.academias, perfil.cargaPorAcademia, perfil.unidades])
    : ''

  const assinatura = [
    linhas,
    JSON.stringify(sessoes),
    pacotes.map((p) => p?.versao ?? '').join(','),
    JSON.stringify(cruas),
  ].join('|')
  if (ultimoHistorico?.assinatura === assinatura) return ultimoHistorico.valor

  const porSessao = new Map<string, Serie[]>()
  pacotes.forEach((p) => p && porSessao.set(p.sessaoId, lerPacote(p.series)))
  for (const s of cruas) {
    const lista = porSessao.get(s.sessaoId)
    if (lista) lista.push(s)
    else porSessao.set(s.sessaoId, [s])
  }
  const todas: Historico['series'] = ids.flatMap((id) => porSessao.get(id) ?? [])
  const series = comLinhas(sessoes, todas, perfil)
  ultimoHistorico = { assinatura, valor: { sessoes, series } }
  return ultimoHistorico.valor
}

export function useHistoricoAoAbrir(): Historico | undefined {
  const [lido, setLido] = useState<Historico>()
  useEffect(() => {
    let vivo = true
    void lerHistorico().then((h) => vivo && setLido(h))
    return () => {
      vivo = false
    }
  }, [])
  return lido
}

const MANTER_ABERTO_MS = 30_000
const ouvintes = new Set<() => void>()
let inscricao: { unsubscribe: () => void } | null = null
let encerrar: ReturnType<typeof setTimeout> | undefined
let atualizado = false

function inscreverHistorico(avisar: () => void) {
  ouvintes.add(avisar)
  clearTimeout(encerrar)
  if (!inscricao) {
    atualizado = false
    inscricao = liveQuery(lerHistorico).subscribe({
      next: () => {
        atualizado = true
        ouvintes.forEach((f) => f())
      },
    })
  }
  return () => {
    ouvintes.delete(avisar)
    if (ouvintes.size) return
    encerrar = setTimeout(() => {
      inscricao?.unsubscribe()
      inscricao = null
      atualizado = false
    }, MANTER_ABERTO_MS)
  }
}

export function useHistorico(): Historico | undefined {
  return useSyncExternalStore(inscreverHistorico, () =>
    atualizado ? ultimoHistorico?.valor : undefined,
  )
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

export function useTemSeries(chave: string): boolean | undefined {
  return useLiveQuery(
    async () => (await db.series.where('chave').equals(chave).count()) > 0,
    [chave],
  )
}

export interface HistoricoChave {
  ultima: Serie[]
  anteriores: Serie[]
  primeiraVez: string | null
}

async function lerHistoricoChaves(
  sessaoId: string,
  lista: string,
): Promise<Record<string, HistoricoChave>> {
  const resultado: Record<string, HistoricoChave> = {}
  for (const linha of lista ? lista.split('|') : []) {
    const anteriores = await seriesAnterioresDaLinha(linha, sessaoId)
    resultado[linha] = {
      ultima: await ultimasSeriesDaLinha(linha, sessaoId),
      anteriores,
      primeiraVez: anteriores.length ? null : await textoDaPrimeiraVez(linha, sessaoId),
    }
  }
  return resultado
}

export function useHistoricoChaves(
  sessaoId: string | undefined,
  linhas: string[],
  versao = 0,
): Record<string, HistoricoChave> | undefined {
  const lista = [...new Set(linhas)].sort().join('|')
  const [lido, setLido] = useState<{
    sessaoId: string
    lista: string
    valor: Record<string, HistoricoChave>
  }>()
  useEffect(() => {
    if (!sessaoId) return
    let vivo = true
    void lerHistoricoChaves(sessaoId, lista).then((valor) => {
      if (vivo) setLido({ sessaoId, lista, valor })
    })
    return () => {
      vivo = false
    }
  }, [sessaoId, lista, versao])
  if (!sessaoId) return {}
  return lido?.sessaoId === sessaoId && lido.lista === lista ? lido.valor : undefined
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

export function usePassos(): PassosDia[] | undefined {
  return useLiveQuery(() => db.passos.orderBy('data').toArray(), [])
}
