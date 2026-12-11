import { useEffect, useState } from 'react'
import { agora, hojeISO } from '@/dominio/datas'
import { useUi } from '@/store/ui'
import type { Humor } from '@/tipos'

const COM_ESTREIA: readonly Humor[] = ['recorde', 'voltou', 'embalada']
export const DURACAO_ESTREIA_MS = 3000

export function msDesdeEstreia(humor: Humor, hoje = hojeISO(agora())): number | null {
  if (!COM_ESTREIA.includes(humor)) return null
  const vista = useUi.getState().exibicoesHumor[humor]
  if (!vista || vista.dia !== hoje) return 0
  const passou = Date.now() - vista.em
  return passou >= 0 && passou < DURACAO_ESTREIA_MS ? passou : null
}

export function temEstreia(humor: Humor): boolean {
  return msDesdeEstreia(humor) !== null
}

export function useEstreiaHumor(humor: Humor): boolean {
  const [estado, setEstado] = useState(() => ({ humor, estreia: temEstreia(humor) }))
  let atual = estado
  if (estado.humor !== humor) {
    atual = { humor, estreia: temEstreia(humor) }
    setEstado(atual)
  }
  useEffect(() => {
    if (!atual.estreia) return
    const hoje = hojeISO(agora())
    if (useUi.getState().exibicoesHumor[humor]?.dia !== hoje) {
      useUi.getState().marcarExibicaoHumor(humor, { dia: hoje, em: Date.now() })
    }
  }, [atual.estreia, humor])
  return atual.estreia
}
