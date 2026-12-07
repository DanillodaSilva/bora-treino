import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'sistema' | 'claro' | 'escuro'

interface EstadoUi {
  tema: Tema
  definirTema: (tema: Tema) => void
  tecladoAberto: boolean
  definirTeclado: (aberto: boolean) => void
}

export const useUi = create<EstadoUi>()(
  persist(
    (set) => ({
      tema: 'sistema',
      definirTema: (tema) => set({ tema }),
      tecladoAberto: false,
      definirTeclado: (tecladoAberto) => set({ tecladoAberto }),
    }),
    { name: 'bora-ui', partialize: (s) => ({ tema: s.tema }) },
  ),
)
