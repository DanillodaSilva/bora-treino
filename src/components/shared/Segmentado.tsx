import type { KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'

interface Props<T extends string> {
  rotulo: string
  opcoes: { valor: T; rotulo: string }[]
  valor: T
  aoMudar: (valor: T) => void
}

export function Segmentado<T extends string>({ rotulo, opcoes, valor, aoMudar }: Props<T>) {
  function setas(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!passo) return
    e.preventDefault()
    const atual = opcoes.findIndex((o) => o.valor === valor)
    const nova = (atual + passo + opcoes.length) % opcoes.length
    aoMudar(opcoes[nova].valor)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]')[nova]?.focus()
  }

  return (
    <div
      role="radiogroup"
      aria-label={rotulo}
      onKeyDown={setas}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-botao bg-card-2 p-1"
    >
      {opcoes.map((o) => (
        <button
          key={o.valor}
          type="button"
          role="radio"
          aria-checked={o.valor === valor}
          tabIndex={o.valor === valor ? 0 : -1}
          onClick={() => aoMudar(o.valor)}
          className={cn(
            'min-h-12 min-w-0 rounded-campo px-1 text-label transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
            o.valor === valor
              ? 'bg-card font-semibold text-foreground shadow-sm dark:bg-border'
              : 'text-muted-foreground',
          )}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}
