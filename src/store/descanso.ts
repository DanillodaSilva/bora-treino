import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { agora } from '@/dominio/datas'

interface EstadoDescanso {
  sessaoId: string | null
  fimEm: number | null
  totalSeg: number
  iniciar: (sessaoId: string, segundos: number) => void
  somar: (segundos: number) => void
  encerrar: () => void
}

export const useDescanso = create<EstadoDescanso>()(
  persist(
    (set, get) => ({
      sessaoId: null,
      fimEm: null,
      totalSeg: 0,
      iniciar: (sessaoId, segundos) =>
        set({ sessaoId, fimEm: agora().getTime() + segundos * 1000, totalSeg: segundos }),
      somar: (segundos) => {
        const { fimEm, totalSeg } = get()
        if (fimEm === null) return
        set({ fimEm: fimEm + segundos * 1000, totalSeg: totalSeg + segundos })
      },
      encerrar: () => set({ sessaoId: null, fimEm: null, totalSeg: 0 }),
    }),
    { name: 'bora-descanso' },
  ),
)
