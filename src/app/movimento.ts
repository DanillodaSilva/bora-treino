import type { Transition } from 'motion/react'

export const mola: Transition = { type: 'spring', stiffness: 420, damping: 32 }
export const molaSuave: Transition = { type: 'spring', stiffness: 260, damping: 26 }

export const DUR_RAPIDA = 0.15
export const DUR_BASE = 0.24
export const DUR_LENTA = 0.4
export const EASE_SAIDA = [0.22, 1, 0.36, 1] as const

export const fadeReduzido: Transition = { duration: DUR_RAPIDA, ease: 'linear' }
