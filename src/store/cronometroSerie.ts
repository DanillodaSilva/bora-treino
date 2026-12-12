import { create } from 'zustand'
import { agora } from '@/dominio/datas'
import { SEGUNDOS_MAX } from '@/dominio/formatoSerie'

export const CONTAGEM_SEG = 3

interface EstadoCronometro {
  serieId: string | null
  inicioEm: number
  iniciar: (serieId: string) => void
  encerrar: () => void
}

export const useCronometroSerie = create<EstadoCronometro>()((set) => ({
  serieId: null,
  inicioEm: 0,
  iniciar: (serieId) => set({ serieId, inicioEm: agora().getTime() + CONTAGEM_SEG * 1000 }),
  encerrar: () => set({ serieId: null }),
}))

export interface Leitura {
  contagem: number
  ms: number
  segundos: number
}

export function lerCronometro(inicioEm: number, instante: number): Leitura {
  const ms = Math.min(SEGUNDOS_MAX * 1000, Math.max(0, instante - inicioEm))
  const falta = inicioEm - instante
  return {
    contagem: falta > 0 ? Math.min(CONTAGEM_SEG, Math.ceil(falta / 1000)) : 0,
    ms,
    segundos: Math.floor(ms / 1000),
  }
}
