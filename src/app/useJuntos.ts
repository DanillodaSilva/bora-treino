import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { db } from '@/db/banco'
import { useHistorico, usePerfil } from '@/db/consultas'
import { hojeISO } from '@/dominio/datas'
import { diasTreinados } from '@/dominio/estatisticas'
import { type Desafio, diasPorSemana } from '@/dominio/juntos'
import { useAgora } from '@/lib/useAgora'
import { mensagemJuntos } from '@/nuvem/amigos'
import { atualizarAmigos } from './useAmigos'

export function useJuntos() {
  const guardado = useLiveQuery(async () => (await db.amigos.get('amigos')) ?? null, [])
  const perfil = usePerfil()
  const historico = useHistorico()
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (!guardado?.cartao || !guardado.juntos || !perfil || !historico) return null
    const treinados = diasTreinados(historico.sessoes)
    const nomes = new Map(guardado.lista.map((a) => [a.uid, a]))
    const aVista = <T extends { id: string; uid: string }>(itens: T[]) =>
      itens.flatMap((item) => {
        const amigo = nomes.get(item.uid)
        return amigo && !guardado.dispensados?.includes(item.id) ? [{ item, amigo }] : []
      })
    const meusDias = (d: Desafio) => {
      const dias = guardado.finais?.[d.id] ?? diasPorSemana(d, treinados)
      const cumprido = perfil.desafiosCumpridos?.includes(d.id)
      return cumprido ? dias.map((n) => Math.max(n, d.minhaMeta ?? 0)) : dias
    }
    return {
      hoje,
      perfil,
      sessoes: historico.sessoes,
      desafios: aVista(guardado.juntos.desafios),
      combinados: aVista(guardado.juntos.combinados),
      meusDias,
    }
  }, [guardado, perfil, historico, hoje])
}

export type DadosJuntos = NonNullable<ReturnType<typeof useJuntos>>

export function useAcaoJuntos(sobre: 'desafio' | 'combinado') {
  const [ocupado, setOcupado] = useState(false)
  async function fazer(acao: () => Promise<void>, pronto: string): Promise<boolean> {
    setOcupado(true)
    try {
      await acao()
      toast.success(pronto)
      return true
    } catch (e) {
      toast.error(mensagemJuntos(e, sobre))
      return false
    } finally {
      await atualizarAmigos().catch(() => undefined)
      setOcupado(false)
    }
  }
  return { ocupado, fazer }
}
