import { createElement, useEffect, useMemo } from 'react'
import { toast } from 'sonner'
import { Capi } from '@/components/capi/Capi'
import { useHistorico, usePerfil } from '@/db/consultas'
import { hojeISO } from '@/dominio/datas'
import { MISSAO } from '@/dominio/missoes'
import { semanasSeguidas } from '@/dominio/semanas'
import { useAgora } from '@/lib/useAgora'
import { useUi } from '@/store/ui'
import { useMissoes } from './useMissoes'

const capiPequena = () => createElement(Capi, { estagio: 0, humor: 'feliz', tamanho: 32 })

export function useAvisosMotivacao(): void {
  const missoes = useMissoes()
  const perfil = usePerfil()
  const historico = useHistorico()
  const hoje = hojeISO(useAgora(60_000))

  useEffect(() => {
    if (!missoes) return
    const { semana } = missoes
    const avisadas = useUi.getState().missoesAvisadas.filter((c) => c.startsWith(semana.inicio))
    const novas = semana.missoes.filter(
      (m) => m.concluida && !avisadas.includes(`${semana.inicio}:${m.id}`),
    )
    if (!novas.length) return
    for (const m of novas) {
      toast(`Missão cumprida: ${m.texto}`, {
        description: `+${MISSAO.xp} XP · +${MISSAO.moedas} moedas`,
        icon: capiPequena(),
      })
    }
    useUi
      .getState()
      .marcarMissoesAvisadas([...avisadas, ...novas.map((m) => `${semana.inicio}:${m.id}`)])
  }, [missoes])

  const ultimaPassada = useMemo(() => {
    if (!perfil || !historico) return null
    return semanasSeguidas(historico.sessoes, perfil.diasPorSemana, hoje).historico.at(-2) ?? null
  }, [perfil, historico, hoje])

  useEffect(() => {
    if (ultimaPassada?.estado !== 'protegida') return
    if (useUi.getState().escudoAvisado === ultimaPassada.inicio) return
    useUi.getState().marcarEscudoAvisado(ultimaPassada.inicio)
    toast(`Seu escudo salvou a sequência de ${ultimaPassada.semanas} semanas`, {
      icon: capiPequena(),
    })
  }, [ultimaPassada])
}
