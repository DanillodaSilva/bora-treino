import { numeroCarga } from '@/dominio/formatos'
import { cn } from '@/lib/utils'

const MAXIMO = 6

function Elefante({ meio = false, className }: { meio?: boolean; className?: string }) {
  return (
    <svg
      viewBox={meio ? '62 0 62 92' : '0 0 124 92'}
      className={cn('h-full w-auto', className)}
      aria-hidden="true"
    >
      <path
        d="M14 44 C8 48 7 56 9 64"
        fill="none"
        stroke="var(--p-zinco-400)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <g fill="var(--p-zinco-400)">
        <rect x="32" y="58" width="13" height="28" rx="5" />
        <rect x="66" y="58" width="13" height="28" rx="5" />
      </g>
      <g fill="var(--p-zinco-200)">
        <rect x="18" y="60" width="14" height="28" rx="5" />
        <rect x="52" y="60" width="14" height="28" rx="5" />
        <rect x="12" y="18" width="72" height="54" rx="26" />
        <rect x="70" y="10" width="38" height="40" rx="18" />
      </g>
      <path
        d="M101 34 C108 44 108 56 106 66 C105 73 110 76 115 72"
        fill="none"
        stroke="var(--p-zinco-200)"
        strokeWidth="11"
        strokeLinecap="round"
      />
      <path d="M92 47 C93 54 99 56 103 52 L99 44 Z" fill="var(--p-zinco-0)" />
      <path
        d="M78 12 C64 6 54 18 58 33 C61 45 74 50 81 41 C85 35 84 18 78 12 Z"
        fill="var(--p-zinco-400)"
      />
      <circle cx="94" cy="26" r="2.6" fill="var(--capi-olho)" />
    </svg>
  )
}

export function Elefantes({ quantidade }: { quantidade: number }) {
  const inteiros = Math.floor(quantidade)
  const meio = quantidade > inteiros
  if (inteiros + (meio ? 1 : 0) > MAXIMO)
    return (
      <div className="flex h-36 items-center justify-center gap-3">
        <Elefante />
        <span className="text-display">×{numeroCarga(quantidade)}</span>
      </div>
    )
  return (
    <div className="flex flex-wrap items-end justify-center gap-x-3 gap-y-2">
      {Array.from({ length: inteiros }, (_, i) => (
        <span key={i} className={cn('block', inteiros > 1 ? 'h-20' : 'h-32')}>
          <Elefante />
        </span>
      ))}
      {meio && (
        <span className={cn('block', inteiros > 1 ? 'h-20' : 'h-32')}>
          <Elefante meio />
        </span>
      )}
    </div>
  )
}
