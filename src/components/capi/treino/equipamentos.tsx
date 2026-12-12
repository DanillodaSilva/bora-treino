import { CABO, CHAO } from './esqueleto'

const METAL = 'var(--p-zinco-400)'
const FERRO = 'var(--p-zinco-600)'
const SUPORTE = 'var(--muted-foreground)'
const LARANJA = 'var(--capi-acessorio)'

export type Equipamento =
  'barra' | 'halteres' | 'halteres-deitados' | 'barra-longa' | 'puxador' | 'pegador' | null

export type Apoio =
  | 'banco-reto'
  | 'banco-inclinado'
  | 'banco-baixo'
  | 'puxada'
  | 'barra-fixa'
  | 'remada'
  | 'polia-alta'
  | 'leg-press'
  | 'cadeira'
  | 'mesa'
  | 'degrau'
  | null

const traco = (cor: string, largura: number) => ({
  stroke: cor,
  strokeWidth: largura,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
})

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
  switch (tipo) {
    case 'barra':
    case 'puxador':
      return <circle r="4.6" fill={METAL} stroke={FERRO} strokeWidth="1.4" />
    case 'halteres':
      return (
        <g>
          <circle r="11" fill={FERRO} />
          <circle r="6.6" fill="none" stroke={LARANJA} strokeWidth="2.4" />
          <circle r="2.6" fill={METAL} />
        </g>
      )
    case 'halteres-deitados':
      return (
        <g>
          <rect x="-13" y="-2" width="26" height="4" rx="2" fill={METAL} />
          <rect x="-20" y="-8.5" width="8" height="17" rx="2.5" fill={FERRO} />
          <rect x="12" y="-8.5" width="8" height="17" rx="2.5" fill={FERRO} />
          <path d="M-16 -5 V5 M16 -5 V5" {...traco(LARANJA, 2)} />
        </g>
      )
    case 'pegador':
      return <path d="M0 -7 V7 M0 -7 L10 0 L0 7" {...traco(METAL, 3.4)} />
    default:
      return null
  }
}

export function BarraFixaNaFrente() {
  return <path d="M-92 48 H92" {...traco(METAL, 6)} />
}

export function BarraLonga() {
  return (
    <g>
      <path d="M-84 7 L-74 0 H74 L84 7" {...traco(FERRO, 6.5)} />
      <path d="M-83 6.4 L-74 0 H74 L83 6.4" {...traco(METAL, 3.4)} />
    </g>
  )
}

export function Cabo() {
  return (
    <path
      d={`M0 0 V${CABO}`}
      stroke={SUPORTE}
      strokeWidth="2.2"
      vectorEffect="non-scaling-stroke"
    />
  )
}

export function PlataformaNoPe() {
  return (
    <g>
      <path d="M8 20 V58" {...traco(SUPORTE, 6)} />
      <circle cx="8" cy="40" r="17" fill={FERRO} />
      <circle cx="8" cy="40" r="11" fill="none" stroke={LARANJA} strokeWidth="3" />
      <rect x="-22" y="11.5" width="60" height="9" rx="3" fill={METAL} />
    </g>
  )
}

export function RoloNaCanela({ atras }: { atras?: boolean }) {
  const x = atras ? -15 : 15
  return (
    <g>
      <path d={`M0 0 L${x} 22`} {...traco(SUPORTE, 4)} />
      <circle cx={x} cy="22" r="7.5" fill={LARANJA} />
      <circle cx={x} cy="22" r="2.6" fill={FERRO} />
    </g>
  )
}

export function ApoioLado({ tipo }: { tipo: Apoio }) {
  switch (tipo) {
    case 'banco-reto':
      return (
        <g>
          <path d={`M62 188 V${CHAO} M140 188 V${CHAO}`} stroke={SUPORTE} strokeWidth="6" />
          <path d={`M50 ${CHAO - 2} H74 M128 ${CHAO - 2} H152`} {...traco(SUPORTE, 4)} />
          <rect x="22" y="178" width="136" height="12" rx="6" fill={LARANJA} />
        </g>
      )
    case 'banco-inclinado':
      return (
        <g>
          <path d={`M96 168 L82 ${CHAO} M132 190 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <path d={`M72 ${CHAO - 2} H94 M120 ${CHAO - 2} H144`} {...traco(SUPORTE, 4)} />
          <path d="M112 182 L34 137" {...traco(LARANJA, 12)} />
          <path d="M122 184 H150" {...traco(LARANJA, 12)} />
        </g>
      )
    case 'banco-baixo':
      return (
        <g>
          <path d={`M34 190 V${CHAO} M74 190 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <rect x="18" y="185" width="70" height="12" rx="6" fill={LARANJA} />
        </g>
      )
    case 'puxada':
      return (
        <g>
          <path d={`M-98 ${CHAO} V10 H98 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <path d={`M0 200 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <circle cy="12" r="7" fill={METAL} stroke={FERRO} strokeWidth="2" />
          <rect x="-40" y="192" width="80" height="11" rx="5.5" fill={LARANJA} />
        </g>
      )
    case 'barra-fixa':
      return <path d={`M-96 ${CHAO} V48 M96 ${CHAO} V48 M-104 48 H104`} {...traco(SUPORTE, 6)} />
    case 'remada':
      return (
        <g>
          <path d={`M214 ${CHAO} V96 M196 ${CHAO} H228`} {...traco(SUPORTE, 7)} />
          <circle cx="206" cy="142" r="7" fill={METAL} stroke={FERRO} strokeWidth="2" />
          <path d={`M66 196 V${CHAO} M50 198 H206`} {...traco(SUPORTE, 6)} />
          <rect x="52" y="186" width="62" height="12" rx="6" fill={LARANJA} />
          <path d="M155 198 V158" {...traco(METAL, 8)} />
        </g>
      )
    case 'polia-alta':
      return (
        <g>
          <path d={`M214 ${CHAO} V18 H172 M196 ${CHAO} H228`} {...traco(SUPORTE, 7)} />
          <rect x="204" y="112" width="20" height="62" rx="4" fill={FERRO} />
          <path d="M206 128 H222 M206 143 H222 M206 158 H222" {...traco(LARANJA, 2.4)} />
          <circle cx="172" cy="20" r="7" fill={METAL} stroke={FERRO} strokeWidth="2" />
        </g>
      )
    case 'leg-press':
      return (
        <g>
          <path d={`M74 ${CHAO} H212 M140 ${CHAO} V154 L212 82 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <path d={`M74 172 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <path d="M80 190 L42 144" {...traco(LARANJA, 13)} />
          <path d="M90 198 H120" {...traco(LARANJA, 13)} />
        </g>
      )
    case 'cadeira':
      return (
        <g>
          <path d={`M92 172 V${CHAO} M66 ${CHAO - 2} H122`} {...traco(SUPORTE, 7)} />
          <path d="M64 168 L52 92" {...traco(LARANJA, 12)} />
          <path d="M68 171 H116" {...traco(LARANJA, 12)} />
        </g>
      )
    case 'mesa':
      return (
        <g>
          <path d={`M96 186 V${CHAO} M176 186 V${CHAO}`} {...traco(SUPORTE, 6)} />
          <path d={`M84 ${CHAO - 2} H108 M164 ${CHAO - 2} H188`} {...traco(SUPORTE, 4)} />
          <path d="M84 173 L118 180 H186" {...traco(LARANJA, 12)} />
        </g>
      )
    case 'degrau':
      return (
        <g>
          <rect x="112" y="200" width="52" height={CHAO - 200} rx="4" fill={LARANJA} />
          <path d={`M176 ${CHAO} V96`} {...traco(SUPORTE, 6)} />
          <path d="M176 118 H156" {...traco(SUPORTE, 6)} />
        </g>
      )
    default:
      return null
  }
}

export function Chao() {
  return (
    <path d={`M16 ${CHAO + 1} H224`} stroke="var(--border)" strokeWidth="3" strokeLinecap="round" />
  )
}
