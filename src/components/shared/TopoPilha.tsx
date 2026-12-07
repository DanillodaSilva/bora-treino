import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
  titulo: string
  subtitulo?: ReactNode
  aoVoltar: () => void
  acao?: ReactNode
}

export function TopoPilha({ titulo, subtitulo, aoVoltar, acao }: Props) {
  return (
    <header className="sticky top-0 z-20 -mx-4 flex items-center gap-1 bg-background/85 px-1 pt-[max(8px,env(safe-area-inset-top))] pb-2 backdrop-blur-md">
      <Button variant="ghost" size="icon" aria-label="Voltar" onClick={aoVoltar}>
        <ArrowLeft aria-hidden />
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-heading">{titulo}</h1>
        {subtitulo && <p className="truncate text-label text-muted-foreground">{subtitulo}</p>}
      </div>
      {acao && <div className="mr-3 shrink-0">{acao}</div>}
    </header>
  )
}
