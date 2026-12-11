import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { agora } from '@/dominio/datas'
import type { AvisoDescanso } from '@/dominio/descanso'

interface EstadoDescanso {
  sessaoId: string | null
  fimEm: number | null
  totalSeg: number
  aviso: AvisoDescanso | null
  iniciar: (sessaoId: string, segundos: number, aviso?: AvisoDescanso) => void
  definirFim: (fimEm: number) => void
  somar: (segundos: number) => void
  encerrar: () => void
}

export const useDescanso = create<EstadoDescanso>()(
  persist(
    (set, get) => ({
      sessaoId: null,
      fimEm: null,
      totalSeg: 0,
      aviso: null,
      iniciar: (sessaoId, segundos, aviso) =>
        set({
          sessaoId,
          fimEm: agora().getTime() + segundos * 1000,
          totalSeg: segundos,
          aviso: aviso ?? null,
        }),
      definirFim: (fimEm) => {
        const { fimEm: atual, totalSeg } = get()
        if (atual === null || fimEm === atual) return
        set({ fimEm, totalSeg: Math.max(0, totalSeg + Math.round((fimEm - atual) / 1000)) })
      },
      somar: (segundos) => {
        const { fimEm, totalSeg } = get()
        if (fimEm === null) return
        set({ fimEm: fimEm + segundos * 1000, totalSeg: totalSeg + segundos })
      },
      encerrar: () => set({ sessaoId: null, fimEm: null, totalSeg: 0, aviso: null }),
    }),
    { name: 'bora-descanso' },
  ),
)
