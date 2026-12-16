import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db } from '@/db/banco'
import { useHistorico, usePerfil, usePesagens } from '@/db/consultas'
import { fichaAtiva } from '@/db/repositorios'
import { hojeISO } from '@/dominio/datas'
import { montarRelatorio, type EntradaRelatorio, type Periodo } from '@/dominio/relatorio'
import { useAgora } from '@/lib/useAgora'

type Dados = Omit<EntradaRelatorio, 'periodo'>

export function useDadosDoRelatorio(): Dados | undefined {
  const perfil = usePerfil()
  const historico = useHistorico()
  const pesagens = usePesagens()
  const fichas = useLiveQuery(async () => ({
    ficha: (await fichaAtiva()) ?? null,
    treinos: await db.treinos.toArray(),
    exercicios: await db.exercicios.toArray(),
  }))
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (!perfil || !historico || !pesagens || !fichas) return undefined
    return { hoje, perfil, pesagens, ...historico, ...fichas }
  }, [perfil, historico, pesagens, fichas, hoje])
}

export function useRelatorio(dados: Dados | undefined, periodo: Periodo | null) {
  return useMemo(
    () => (dados && periodo ? montarRelatorio({ ...dados, periodo }) : null),
    [dados, periodo],
  )
}
