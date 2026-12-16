import { create } from 'zustand'

interface EstadoFolhaAcademia {
  aberta: boolean
  abrir: () => void
  fechar: () => void
}

export const useFolhaAcademia = create<EstadoFolhaAcademia>((set) => ({
  aberta: false,
  abrir: () => set({ aberta: true }),
  fechar: () => set({ aberta: false }),
}))
