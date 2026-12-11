import { useEffect, useState } from 'react'
import { agora, hojeISO } from '@/dominio/datas'
import { useUi } from '@/store/ui'
import type { Humor } from '@/tipos'

const COM_ESTREIA: readonly Humor[] = ['recorde', 'voltou', 'embalada']

export function temEstreia(humor: Humor, hoje = hojeISO(agora())): boolean {
  return COM_ESTREIA.includes(humor) && useUi.getState().exibicoesHumor[humor] !== hoje
}

export function useEstreiaHumor(humor: Humor): boolean {
  const [estado, setEstado] = useState(() => ({ humor, estreia: temEstreia(humor) }))
  let atual = estado
  if (estado.humor !== humor) {
    atual = { humor, estreia: temEstreia(humor) }
    setEstado(atual)
  }
  useEffect(() => {
    if (atual.estreia) useUi.getState().marcarExibicaoHumor(humor, hojeISO(agora()))
  }, [atual.estreia, humor])
  return atual.estreia
}
