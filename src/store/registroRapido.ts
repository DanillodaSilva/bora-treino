import { create } from 'zustand'

export const MS_SELO_VOLUME = 3000

interface EstadoRegistroRapido {
  servicoAtivo: boolean
  peloVolume: Record<string, number>
  definirServicoAtivo: (ativo: boolean) => void
  marcarPeloVolume: (ids: string[], agora?: number) => void
  limparPeloVolume: (agora?: number) => void
}

export const useRegistroRapido = create<EstadoRegistroRapido>()((set) => ({
  servicoAtivo: false,
  peloVolume: {},
  definirServicoAtivo: (servicoAtivo) => set({ servicoAtivo }),
  marcarPeloVolume: (ids, agora = Date.now()) =>
    set((s) => ({
      peloVolume: { ...s.peloVolume, ...Object.fromEntries(ids.map((id) => [id, agora])) },
    })),
  limparPeloVolume: (agora = Date.now()) =>
    set((s) => ({
      peloVolume: Object.fromEntries(
        Object.entries(s.peloVolume).filter(([, em]) => agora - em < MS_SELO_VOLUME),
      ),
    })),
}))
