import { Lock } from 'lucide-react'
import type { NivelMedalha } from '@/dominio/medalhas'
import { cn } from '@/lib/utils'

export const CORES_NIVEL: Record<NivelMedalha, string> = {
  bronze: '#B87333',
  prata: '#9CA3AF',
  ouro: '#EAB308',
}

export const NOMES_NIVEL: Record<NivelMedalha, string> = {
  bronze: 'Bronze',
  prata: 'Prata',
  ouro: 'Ouro',
}

export function MedalhaIcone({
  nivel,
  conquistada,
  tamanho = 56,
  className,
}: {
  nivel: NivelMedalha
  conquistada: boolean
  tamanho?: number
  className?: string
}) {
  const cor = conquistada ? CORES_NIVEL[nivel] : 'var(--xp-trilho)'
  const borda = conquistada
    ? `color-mix(in oklab, ${CORES_NIVEL[nivel]} 62%, black)`
    : 'color-mix(in oklab, var(--muted-foreground) 45%, var(--xp-trilho))'
  return (
    <span className={cn('relative inline-grid shrink-0', className)} style={{ width: tamanho }}>
      <svg viewBox="0 0 64 64" width={tamanho} height={tamanho} aria-hidden="true">
        <path d="M20 4 L30 4 L36 26 L26 26 Z" fill={conquistada ? 'var(--p-azul-500)' : cor} />
        <path d="M44 4 L34 4 L28 26 L38 26 Z" fill={conquistada ? 'var(--p-vermelho-700)' : cor} />
        <circle cx="32" cy="40" r="19" fill={cor} stroke={borda} strokeWidth="2.5" />
        <circle
          cx="32"
          cy="40"
          r="13"
          fill="none"
          stroke={borda}
          strokeWidth="1.5"
          opacity={conquistada ? 0.55 : 0.8}
        />
        {conquistada && (
          <path
            d="M32 31 l2.6 5.4 5.9 0.8 -4.3 4.1 1 5.9 -5.2 -2.8 -5.2 2.8 1 -5.9 -4.3 -4.1 5.9 -0.8 Z"
            fill="#fff"
            opacity="0.92"
          />
        )}
      </svg>
      {!conquistada && (
        <span className="absolute right-0 bottom-0 grid size-5 place-items-center rounded-full bg-card text-muted-foreground shadow-sm">
          <Lock className="size-3" aria-hidden />
        </span>
      )}
    </span>
  )
}
