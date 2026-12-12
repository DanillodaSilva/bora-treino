import { Check, ChevronDown, Ellipsis, Link2 } from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { mola } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { nomeDoConjunto, type BlocoOrdem, type Passo } from '@/dominio/ordem'
import { cn } from '@/lib/utils'

interface Cabecalho {
  membros: { ordem: number; nome: string; detalhe: ReactNode; extra?: ReactNode }[]
  rodadas: number
  feitas: number
  total: number
  aberto: boolean
  aoAlternar: () => void
  aoAbrirMenu: (ordem: number) => void
}

export function CabecalhoConjunto(props: Cabecalho) {
  const completo = props.feitas === props.total
  const titulo = `${nomeDoConjunto(props.membros.length)} · ${props.rodadas} ${props.rodadas === 1 ? 'rodada' : 'rodadas'}`
  return (
    <div className="pt-1 pb-2">
      <button
        type="button"
        aria-expanded={props.aberto}
        onClick={props.aoAlternar}
        className="flex min-h-12 w-full items-center gap-2 px-3 text-left"
      >
        <Link2 className="size-5 shrink-0 text-accent-text" aria-hidden />
        <span className="tabular min-w-0 flex-1 text-heading">{titulo}</span>
        <span
          className={cn(
            'tabular inline-flex shrink-0 items-center gap-1 text-label',
            completo ? 'text-sucesso' : 'text-muted-foreground',
          )}
        >
          {props.feitas}/{props.total}
          {completo && <Check className="size-4" strokeWidth={3} aria-label="completo" />}
        </span>
        <motion.span
          className="mr-2 text-muted-foreground"
          animate={{ rotate: props.aberto ? 180 : 0 }}
          transition={mola}
          aria-hidden
        >
          <ChevronDown className="size-5" />
        </motion.span>
      </button>
      <ul>
        {props.membros.map((m) => (
          <li key={m.ordem}>
            <div className="flex items-center gap-1 pr-1 pl-3">
              <div className="min-w-0 flex-1 py-1">
                <p className="line-clamp-2 text-body font-semibold">{m.nome}</p>
                <p className="tabular flex flex-wrap items-center gap-x-2 text-label text-muted-foreground">
                  {m.detalhe}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Opções de ${m.nome}`}
                onClick={() => props.aoAbrirMenu(m.ordem)}
              >
                <Ellipsis aria-hidden />
              </Button>
            </div>
            {props.aberto && m.extra && <div className="px-2">{m.extra}</div>}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function RodadasConjunto<B extends BlocoOrdem & { series: { id: string }[] }>({
  passos,
  proximaId,
  linha,
}: {
  passos: Passo<B>[]
  proximaId: string | null
  linha: (passo: Passo<B>) => ReactNode
}) {
  const rodadas = [...new Set(passos.map((p) => p.rodada))]
  return rodadas.map((r) => (
    <section key={r} aria-label={`Rodada ${r}`} className="border-t border-border pt-2 pb-1">
      <h2 className="tabular px-2 pb-1 text-label font-semibold">Rodada {r}</h2>
      <div className="flex flex-col gap-1">
        {passos
          .filter((p) => p.rodada === r)
          .map((p) => {
            const serie = p.serie as B['series'][number]
            return (
              <div
                key={serie.id}
                data-serie={serie.id}
                className={cn(
                  'rounded-campo border-2 transition-colors duration-200',
                  serie.id === proximaId ? 'border-primary' : 'border-transparent',
                )}
              >
                {linha(p)}
              </div>
            )
          })}
      </div>
    </section>
  ))
}
