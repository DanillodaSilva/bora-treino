import { useEffect, useMemo } from 'react'
import { db } from '@/db/banco'
import { useFichaAtiva, useHistorico, usePerfil, usePesagens } from '@/db/consultas'
import { hojeISO, inicioSemana } from '@/dominio/datas'
import { estadoMissoes, sementeMissoes, type EstadoMissoes } from '@/dominio/missoes'
import { useAgora } from '@/lib/useAgora'
import { useConta } from '@/nuvem/conta'

export function useMissoes(): EstadoMissoes | undefined {
  const perfil = usePerfil()
  const historico = useHistorico()
  const ficha = useFichaAtiva()
  const pesagens = usePesagens()
  const uid = useConta((s) => s.usuario?.uid)
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (!perfil || !historico || !pesagens || ficha === undefined) return undefined
    return estadoMissoes(sementeMissoes(uid, perfil.criadoEm), perfil.missoesDesde, hoje, {
      sessoes: historico.sessoes,
      series: historico.series,
      pesagens,
      treinos: ficha?.treinos ?? [],
      diasPorSemana: perfil.diasPorSemana,
    })
  }, [perfil, historico, pesagens, ficha, uid, hoje])
}

export function useMissoesDesde(): void {
  const perfil = usePerfil()
  useEffect(() => {
    if (perfil && !perfil.missoesDesde) {
      void db.perfil.update('perfil', { missoesDesde: inicioSemana(hojeISO()) })
    }
  }, [perfil])
}
