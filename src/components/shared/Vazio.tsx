import type { ReactNode } from 'react'

interface Props {
  titulo: string
  texto?: string
  icone?: ReactNode
  children?: ReactNode
}

export function Vazio({ titulo, texto, icone, children }: Props) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
      {icone && <div className="mb-1 text-accent-text">{icone}</div>}
      <p className="text-heading">{titulo}</p>
      {texto && <p className="max-w-xs text-body text-muted-foreground">{texto}</p>}
      {children && <div className="mt-2 flex w-full flex-col gap-2">{children}</div>}
    </div>
  )
}
