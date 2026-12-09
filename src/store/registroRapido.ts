import { create } from 'zustand'
import { agora as relogio } from '@/dominio/datas'

export const MS_SELO_VOLUME = 3000

interface EstadoRegistroRapido {
  notificacoes: boolean
  peloVolume: Record<string, number>
  definirNotificacoes: (permitidas: boolean) => void
  marcarPeloVolume: (ids: string[], agora?: number) => void
  limparPeloVolume: (agora?: number) => void
}

export const useRegistroRapido = create<EstadoRegistroRapido>()((set) => ({
  notificacoes: false,
  peloVolume: {},
  definirNotificacoes: (notificacoes) => set({ notificacoes }),
  marcarPeloVolume: (ids, agora = relogio().getTime()) =>
    set((s) => ({
      peloVolume: { ...s.peloVolume, ...Object.fromEntries(ids.map((id) => [id, agora])) },
    })),
  limparPeloVolume: (agora = relogio().getTime()) =>
    set((s) => ({
      peloVolume: Object.fromEntries(
        Object.entries(s.peloVolume).filter(([, em]) => agora - em < MS_SELO_VOLUME),
      ),
    })),
}))
