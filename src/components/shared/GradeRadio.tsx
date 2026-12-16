import type { KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface Props<T> {
  tituloId: string
  opcoes: { valor: T; rotulo: string }[]
  valor: T
  aoMudar: (valor: T) => void
}

export function GradeRadio<T extends string | number | null>({
  tituloId,
  opcoes,
  valor,
  aoMudar,
}: Props<T>) {
  const atual = opcoes.findIndex((o) => o.valor === valor)

  function setas(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!passo) return
    e.preventDefault()
    const i = (Math.max(atual, 0) + passo + opcoes.length) % opcoes.length
    aoMudar(opcoes[i].valor)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[i]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-labelledby={tituloId}
      onKeyDown={setas}
      className="grid grid-cols-3 gap-2"
    >
      {opcoes.map((o, i) => (
        <button
          key={o.valor ?? 'nao'}
          type="button"
          role="radio"
          aria-checked={i === atual}
          tabIndex={i === Math.max(atual, 0) ? 0 : -1}
          onClick={() => aoMudar(o.valor)}
          className={cn(
            'tabular flex min-h-12 min-w-0 items-center justify-center rounded-campo border px-1 text-label transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
            i === atual
              ? 'border-primary bg-primary/14 font-semibold text-foreground'
              : 'border-border text-muted-foreground',
          )}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}
