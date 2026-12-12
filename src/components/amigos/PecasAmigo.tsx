import { CircleCheck, Flame } from 'lucide-react'
import { MotionConfig } from 'motion/react'
import { Capi } from '@/components/capi/Capi'
import { textoSemanas } from '@/components/motivacao/Semanas'
import type { Amigo, PessoaBase } from '@/dominio/amigos'
import { cn } from '@/lib/utils'

export function CapiParada({ pessoa, tamanho }: { pessoa: PessoaBase; tamanho: number }) {
  return (
    <MotionConfig reducedMotion="always">
      <Capi
        estagio={pessoa.estagio}
        humor="feliz"
        tamanho={tamanho}
        nome={pessoa.capi}
        itens={pessoa.visual}
        className="shrink-0"
      />
    </MotionConfig>
  )
}

export function PontosSemana({ dias, meta }: { dias: number; meta: number }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {Array.from({ length: Math.max(dias, meta) }, (_, i) => (
        <span
          key={i}
          className={cn('h-1.5 w-full max-w-7 rounded-full', i < dias ? 'bg-primary' : 'bg-border')}
        />
      ))}
    </span>
  )
}

export function SeloHoje() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sucesso/12 px-2 py-1 text-micro text-sucesso">
      <CircleCheck className="size-3.5" aria-hidden /> Treinou hoje
    </span>
  )
}

export function Sequencia({ amigo, className }: { amigo: Amigo; className?: string }) {
  if (!amigo.semanas) return null
  return (
    <span className={cn('flex items-center gap-1 text-label text-muted-foreground', className)}>
      <Flame className="size-4 shrink-0 text-accent-text" aria-hidden />
      {textoSemanas(amigo.semanas)}
    </span>
  )
}
