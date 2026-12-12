import { useMemo } from 'react'
import { useHistorico, usePerfil } from '@/db/consultas'
import { hojeISO } from '@/dominio/datas'
import { visualValido } from '@/dominio/loja'
import { mesesComResumo, resumoMes } from '@/dominio/resumoMes'
import { useAgora } from '@/lib/useAgora'
import { useMedalhas, useMissoes } from './useMissoes'

export function useResumoMes(mes: string) {
  const perfil = usePerfil()
  const historico = useHistorico()
  const missoes = useMissoes()
  const medalhas = useMedalhas()
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (perfil === null) return null
    if (!perfil || !historico || !missoes || !medalhas) return undefined
    if (!mesesComResumo(historico.sessoes, hoje).includes(mes)) return null
    return {
      perfil,
      itens: visualValido(perfil.visual, perfil.compras),
      resumo: resumoMes({
        mes,
        sessoes: historico.sessoes,
        series: historico.series,
        diasPorSemana: perfil.diasPorSemana,
        missoes: missoes.recompensas,
        medalhas,
      }),
    }
  }, [perfil, historico, missoes, medalhas, mes, hoje])
}
