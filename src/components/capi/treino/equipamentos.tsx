import { CHAO } from './esqueleto'

const METAL = 'var(--p-zinco-400)'
const FERRO = 'var(--p-zinco-600)'
const SUPORTE = 'var(--muted-foreground)'
const LARANJA = 'var(--capi-acessorio)'

export type Equipamento = 'barra' | 'halteres' | null
export type Apoio = 'banco-reto' | null

export function EquipamentoAtras({ tipo }: { tipo: Equipamento }) {
  if (tipo !== 'barra') return null
  return (
    <g>
      <circle r="21" fill={FERRO} />
      <circle r="14.5" fill="none" stroke={LARANJA} strokeWidth="3" />
      <circle r="6" fill={METAL} />
    </g>
  )
}

export function EquipamentoNaFrente({ tipo }: { tipo: Equipamento }) {
  if (tipo !== 'barra') return null
  return (
    <g>
      <circle r="4.6" fill={METAL} stroke={FERRO} strokeWidth="1.4" />
    </g>
  )
}

export function ApoioLado({ tipo }: { tipo: Apoio }) {
  if (tipo !== 'banco-reto') return null
  return (
    <g>
      <path d={`M62 188 V${CHAO} M140 188 V${CHAO}`} stroke={SUPORTE} strokeWidth="6" />
      <path
        d={`M50 ${CHAO - 2} H74 M128 ${CHAO - 2} H152`}
        stroke={SUPORTE}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="22" y="178" width="136" height="12" rx="6" fill={LARANJA} />
    </g>
  )
}

export function Chao() {
  return (
    <path d={`M16 ${CHAO + 1} H224`} stroke="var(--border)" strokeWidth="3" strokeLinecap="round" />
  )
}
