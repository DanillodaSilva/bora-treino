import { ChevronDown, MapPin, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useFolhaAcademia } from '@/store/academia'
import { useUi } from '@/store/ui'

export function BotaoAcademia({ nome, aoAbrir }: { nome: string; aoAbrir: () => void }) {
  return (
    <button
      type="button"
      onClick={aoAbrir}
      aria-label={`Academia: ${nome}. Trocar`}
      className="-ml-2 inline-flex min-h-12 max-w-full items-center gap-1.5 self-start rounded-botao px-2 text-label font-semibold text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-card-2"
    >
      <MapPin className="size-4 shrink-0" aria-hidden />
      <span className="min-w-0 truncate">{nome}</span>
      <ChevronDown className="size-4 shrink-0" aria-hidden />
    </button>
  )
}

export function LinhaAcademia({ nome }: { nome: string | null }) {
  const abrir = useFolhaAcademia((s) => s.abrir)
  const fechado = useUi((s) => s.conviteAcademiaFechado)
  if (nome) return <BotaoAcademia nome={nome} aoAbrir={abrir} />
  if (fechado) return null
  return (
    <div className="flex items-center gap-1">
      <p className="min-w-0 flex-1 text-label text-muted-foreground">
        Treina em mais de uma academia?
      </p>
      <Button
        variant="link"
        aria-label="Adicionar academia"
        className="h-12 px-2 text-label"
        onClick={abrir}
      >
        Adicionar
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Não mostrar mais o convite de academias"
        className="-mr-2 text-muted-foreground"
        onClick={() => useUi.setState({ conviteAcademiaFechado: true })}
      >
        <X className="size-4" aria-hidden />
      </Button>
    </div>
  )
}
