import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { mola } from '@/app/movimento'

interface Props {
  icone: ReactNode
  texto: string
  onClick: () => void
}

export function OpcaoMenu({ icone, texto, onClick }: Props) {
  return (
    <li>
      <motion.button
        type="button"
        whileTap={{ scale: 0.98 }}
        transition={mola}
        onClick={onClick}
        className="flex min-h-14 w-full items-center gap-3 rounded-campo px-3 text-left text-body font-semibold active:bg-card-2 [&_svg]:size-5 [&_svg]:text-accent-text"
      >
        {icone}
        {texto}
      </motion.button>
    </li>
  )
}
