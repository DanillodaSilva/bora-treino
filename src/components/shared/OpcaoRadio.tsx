import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { mola } from '@/app/movimento'
import { cn } from '@/lib/utils'

interface Props {
  ativo: boolean
  onClick: () => void
  className?: string
  children: ReactNode
}

export function OpcaoRadio({ ativo, onClick, className, children }: Props) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={ativo}
      whileTap={{ scale: 0.98 }}
      transition={mola}
      onClick={onClick}
      className={cn(
        'min-h-18 rounded-campo border-2 p-3 text-left transition-colors',
        ativo ? 'border-primary bg-primary/10' : 'border-transparent bg-card',
        className,
      )}
    >
      {children}
    </motion.button>
  )
}
