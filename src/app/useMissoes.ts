import { useEffect, useMemo } from 'react'
import { db } from '@/db/banco'
import { useFichaAtiva, useHistorico, usePerfil, usePesagens } from '@/db/consultas'
import { recompensasJuntos } from '@/dominio/juntos'
import { visualValido } from '@/dominio/loja'
import { hojeISO, inicioSemana } from '@/dominio/datas'
import { calcularMascote, ganhosPorDia } from '@/dominio/mascote'
import { calcularMedalhas, medalhasNovas, type EstadoMedalha } from '@/dominio/medalhas'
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
    const estado = estadoMissoes(sementeMissoes(uid, perfil.criadoEm), perfil.missoesDesde, hoje, {
      sessoes: historico.sessoes,
      series: historico.series,
      pesagens,
      treinos: ficha?.treinos ?? [],
      trocas: perfil.trocasDeDia,
      diasPorSemana: perfil.diasPorSemana,
    })
    const bonus = recompensasJuntos(perfil.bonusJuntos)
    return { ...estado, recompensas: [...estado.recompensas, ...bonus] }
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

export function useMedalhas(): EstadoMedalha[] | undefined {
  const perfil = usePerfil()
  const historico = useHistorico()
  const pesagens = usePesagens()
  const missoes = useMissoes()
  const hoje = hojeISO(useAgora(60_000))
  return useMemo(() => {
    if (!perfil || !historico || !pesagens || !missoes) return undefined
    const base = {
      sessoes: historico.sessoes,
      series: historico.series,
      diasPorSemana: perfil.diasPorSemana,
    }
    return calcularMedalhas({
      ...base,
      pesagens,
      hoje,
      vistas: perfil.medalhasVistas,
      missoes: missoes.historico,
      xpPorDia: ganhosPorDia({ ...base, missoes: missoes.recompensas }),
    })
  }, [perfil, historico, pesagens, missoes, hoje])
}

export function useMedalhasNovas(): string[] | undefined {
  const estados = useMedalhas()
  const perfil = usePerfil()
  return useMemo(() => {
    if (!estados || !perfil) return undefined
    return medalhasNovas(estados, perfil.medalhasVistas ?? [])
  }, [estados, perfil])
}

export function useVisualCapi() {
  const perfil = usePerfil()
  const historico = useHistorico()
  const missoes = useMissoes()
  return useMemo(() => {
    const estagio = calcularMascote({
      sessoes: historico?.sessoes ?? [],
      series: historico?.series ?? [],
      diasPorSemana: perfil?.diasPorSemana ?? 3,
      treinos: [],
      agora: new Date(),
      missoes: missoes?.recompensas,
    }).estagio
    return {
      estagio,
      nome: perfil?.nomeMascote ?? 'Capi',
      itens: visualValido(perfil?.visual, perfil?.compras),
    }
  }, [perfil, historico, missoes])
}
