import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ModoRegistroRapido } from '@/dominio/registroRapido'

export type Tema = 'sistema' | 'claro' | 'escuro'

interface EstadoUi {
  tema: Tema
  definirTema: (tema: Tema) => void
  tecladoAberto: boolean
  definirTeclado: (aberto: boolean) => void
  rapidoLigado: boolean
  rapidoModo: ModoRegistroRapido
  dicaVolumeVista: boolean
  definirRapidoLigado: (ligado: boolean) => void
  definirRapidoModo: (modo: ModoRegistroRapido) => void
  dispensarDicaVolume: () => void
}

export const useUi = create<EstadoUi>()(
  persist(
    (set) => ({
      tema: 'sistema',
      definirTema: (tema) => set({ tema }),
      tecladoAberto: false,
      definirTeclado: (tecladoAberto) => set({ tecladoAberto }),
      rapidoLigado: false,
      rapidoModo: 'andamento',
      dicaVolumeVista: false,
      definirRapidoLigado: (rapidoLigado) => set({ rapidoLigado }),
      definirRapidoModo: (rapidoModo) => set({ rapidoModo }),
      dispensarDicaVolume: () => set({ dicaVolumeVista: true }),
    }),
    {
      name: 'bora-ui',
      partialize: (s) => ({
        tema: s.tema,
        rapidoLigado: s.rapidoLigado,
        rapidoModo: s.rapidoModo,
        dicaVolumeVista: s.dicaVolumeVista,
      }),
    },
  ),
)
