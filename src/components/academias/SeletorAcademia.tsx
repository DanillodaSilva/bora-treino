import type { KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'
import type { Academia, Id } from '@/tipos'

interface Props {
  academias: Academia[]
  atual: Id | undefined
  aoEscolher: (id: Id) => void
}

export function SeletorAcademia({ academias, atual, aoEscolher }: Props) {
  function setas(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!passo) return
    e.preventDefault()
    const i = academias.findIndex((a) => a.id === atual)
    const nova = (i + passo + academias.length) % academias.length
    aoEscolher(academias[nova].id)
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]')[nova]?.focus()
  }

  return (
    <div role="radiogroup" aria-label="Academia" onKeyDown={setas} className="flex flex-wrap gap-2">
      {academias.map(({ id, nome }) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={id === atual}
          tabIndex={id === atual ? 0 : -1}
          onClick={() => aoEscolher(id)}
          className={cn(
            'min-h-12 max-w-full rounded-campo border px-4 text-label break-words transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
            id === atual
              ? 'border-primary bg-primary/14 font-semibold text-foreground'
              : 'border-border text-muted-foreground',
          )}
        >
          {nome}
        </button>
      ))}
    </div>
  )
}
