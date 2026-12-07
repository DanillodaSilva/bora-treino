import { motion } from 'motion/react'
import { DUR_LENTA, EASE_SAIDA } from '@/app/movimento'
import { fmtInteiro } from '@/dominio/formatos'
import { cn } from '@/lib/utils'

interface Props {
  atual: number
  total: number | null
  className?: string
  animarDe?: number
}

export function BarraXp({ atual, total, className, animarDe }: Props) {
  const fracao = total ? Math.min(1, atual / total) : 1
  const inicio = total && animarDe !== undefined ? Math.min(1, animarDe / total) : fracao
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div
        className="h-2.5 overflow-hidden rounded-full bg-xp-trilho"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total ?? atual}
        aria-valuenow={atual}
        aria-label="Experiência no estágio"
      >
        <motion.div
          className="h-full w-full origin-left rounded-full"
          style={{ background: 'var(--xp-barra)' }}
          initial={{ scaleX: inicio }}
          animate={{ scaleX: fracao }}
          transition={{ duration: DUR_LENTA, ease: EASE_SAIDA }}
        />
      </div>
      <span className="tabular text-label text-muted-foreground">
        {total ? `${fmtInteiro(atual)} / ${fmtInteiro(total)} XP` : 'Nível máximo alcançado'}
      </span>
    </div>
  )
}
