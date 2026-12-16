import { useMemo } from 'react'
import { useHistorico, usePerfil } from '@/db/consultas'
import { hojeISO } from '@/dominio/datas'
import { visualValido } from '@/dominio/loja'
import { calcularMascote } from '@/dominio/mascote'
import { anosComRetrospectiva, retrospectiva } from '@/dominio/retrospectiva'
import { useAgora } from '@/lib/useAgora'
import { useMedalhas, useMissoes } from './useMissoes'

export function useRetrospectiva(ano: number) {
  const perfil = usePerfil()
  const historico = useHistorico()
  const missoes = useMissoes()
  const medalhas = useMedalhas()
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (perfil === null) return null
    if (!perfil || !historico || !missoes || !medalhas) return undefined
    const { sessoes, series } = historico
    if (!anosComRetrospectiva(sessoes).some((a) => a.ano === ano)) return null
    const base = {
      sessoes,
      series,
      diasPorSemana: perfil.diasPorSemana,
      missoes: missoes.recompensas,
    }
    return {
      perfil,
      itens: visualValido(perfil.visual, perfil.compras),
      estagio: calcularMascote({ ...base, treinos: [], agora: new Date(`${hoje}T12:00`) }).estagio,
      retro: retrospectiva({ ...base, ano, hoje, medalhas }),
    }
  }, [perfil, historico, missoes, medalhas, ano, hoje])
}
