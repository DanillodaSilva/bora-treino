import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Tema = 'sistema' | 'claro' | 'escuro'

interface EstadoUi {
  tema: Tema
  definirTema: (tema: Tema) => void
}

export const useUi = create<EstadoUi>()(
  persist((set) => ({ tema: 'sistema', definirTema: (tema) => set({ tema }) }), {
    name: 'bora-ui',
  }),
)
