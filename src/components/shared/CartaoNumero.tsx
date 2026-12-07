import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  rotulo: string
  valor: ReactNode
  unidade?: string
  destaque?: 'recorde' | 'sucesso'
  className?: string
}

export function CartaoNumero({ rotulo, valor, unidade, destaque, className }: Props) {
  return (
    <div
      className={cn('flex min-w-0 flex-col gap-0.5 rounded-campo bg-card-2 px-3 py-2.5', className)}
    >
      <span className="text-micro break-words text-muted-foreground">{rotulo}</span>
      <span
        className={cn(
          'tabular break-words text-heading',
          destaque === 'recorde' && 'text-recorde',
          destaque === 'sucesso' && 'text-sucesso',
        )}
      >
        {valor}
        {unidade && <span className="ml-0.5 text-label text-muted-foreground">{unidade}</span>}
      </span>
    </div>
  )
}
