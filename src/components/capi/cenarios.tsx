import type { ReactElement, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tema = 'claro' | 'escuro'
type Par = readonly [claro: string, escuro: string]
type Cores<K extends string> = Record<K, Par>

function pintar<K extends string>(cores: Cores<K>, tema: Tema): Record<K, string> {
  const i = tema === 'claro' ? 0 : 1
  return Object.fromEntries(
    Object.entries<Par>(cores).map(([nome, par]) => [nome, par[i]]),
  ) as Record<K, string>
}

const PARQUE: Cores<
  'ceu' | 'nuvem' | 'morro' | 'grama' | 'trilha' | 'copa' | 'copaLuz' | 'tronco' | 'banco' | 'pe'
> = {
  ceu: ['#cfecff', '#2a2f55'],
  nuvem: ['#ffffff', '#434a78'],
  morro: ['#b5e0a3', '#2c4a52'],
  grama: ['#86c96f', '#28503f'],
  trilha: ['#a3d98c', '#336149'],
  copa: ['#4f9f5a', '#1d5a48'],
  copaLuz: ['#69b56c', '#2a6f57'],
  tronco: ['#8b5e3f', '#4b3833'],
  banco: ['#d9925a', '#8a5a43'],
  pe: ['#6d4a35', '#35282a'],
}

function Arvore({ x, y, c }: { x: number; y: number; c: Record<string, string> }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-6" y="-46" width="12" height="50" rx="5" fill={c.tronco} />
      <circle cy="-74" r="38" fill={c.copa} />
      <circle cx="-11" cy="-85" r="17" fill={c.copaLuz} />
    </g>
  )
}

function Parque({ tema }: { tema: Tema }) {
  const c = pintar(PARQUE, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <g fill={c.nuvem}>
        <rect x="206" y="28" width="72" height="18" rx="9" />
        <circle cx="230" cy="28" r="14" />
        <circle cx="251" cy="31" r="10" />
      </g>
      <ellipse cx="70" cy="176" rx="150" ry="52" fill={c.morro} />
      <ellipse cx="300" cy="180" rx="140" ry="44" fill={c.morro} />
      <Arvore x={46} y={158} c={c} />
      <Arvore x={326} y={150} c={c} />
      <rect y="152" width="360" height="48" fill={c.grama} />
      <ellipse cx="180" cy="188" rx="150" ry="20" fill={c.trilha} />
      <g fill={c.pe}>
        <rect x="262" y="146" width="5" height="22" rx="2.5" />
        <rect x="306" y="146" width="5" height="22" rx="2.5" />
      </g>
      <g fill={c.banco}>
        <rect x="254" y="126" width="65" height="7" rx="3.5" />
        <rect x="254" y="136" width="65" height="7" rx="3.5" />
        <rect x="250" y="148" width="73" height="8" rx="4" />
      </g>
    </>
  )
}

const PRAIA: Cores<
  | 'ceu'
  | 'faixa'
  | 'sol'
  | 'mar'
  | 'onda'
  | 'espuma'
  | 'areia'
  | 'areiaLuz'
  | 'tronco'
  | 'folha'
  | 'folhaLuz'
  | 'coco'
  | 'estrela'
> = {
  ceu: ['#bfe8ff', '#3d2f5f'],
  faixa: ['#dff4ff', '#7d4668'],
  sol: ['#ffd45e', '#ffab66'],
  mar: ['#56bddb', '#2f5280'],
  onda: ['#86d3e8', '#446c9b'],
  espuma: ['#f3fcff', '#8fa8c8'],
  areia: ['#f6dfa9', '#7b5f63'],
  areiaLuz: ['#fcecc5', '#8d6f6f'],
  tronco: ['#a8744a', '#4c3540'],
  folha: ['#3f9c5c', '#215a50'],
  folhaLuz: ['#5fb56d', '#2f7462'],
  coco: ['#70492f', '#33232c'],
  estrela: ['#f08a5d', '#c46f5c'],
}

function Praia({ tema }: { tema: Tema }) {
  const c = pintar(PRAIA, tema)
  const folhas: [number, string][] = [
    [-168, c.folha],
    [-125, c.folhaLuz],
    [-62, c.folha],
    [-18, c.folhaLuz],
    [22, c.folha],
    [158, c.folhaLuz],
  ]
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <rect y="66" width="360" height="40" fill={c.faixa} />
      <circle cx="62" cy={tema === 'claro' ? 44 : 92} r="25" fill={c.sol} />
      <rect y="98" width="360" height="62" fill={c.mar} />
      <g fill={c.onda}>
        <rect x="20" y="110" width="62" height="5" rx="2.5" />
        <rect x="214" y="106" width="46" height="5" rx="2.5" />
        <rect x="92" y="124" width="36" height="5" rx="2.5" />
        <rect x="240" y="130" width="54" height="5" rx="2.5" />
      </g>
      <path d="M0 148 Q45 138 90 147 T180 147 T270 147 T360 145 V200 H0 Z" fill={c.espuma} />
      <path d="M0 155 Q45 145 90 154 T180 154 T270 154 T360 152 V200 H0 Z" fill={c.areia} />
      <ellipse cx="180" cy="189" rx="120" ry="14" fill={c.areiaLuz} />
      <path
        d="M318 172 Q322 120 300 74"
        stroke={c.tronco}
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      <g transform="translate(300 72)">
        {folhas.map(([graus, cor]) => (
          <path
            key={graus}
            transform={`rotate(${graus})`}
            d="M0 0 Q28 -18 58 4 Q28 8 0 0 Z"
            fill={cor}
          />
        ))}
        <circle cx="-5" cy="6" r="6" fill={c.coco} />
        <circle cx="7" cy="8" r="6" fill={c.coco} />
      </g>
      <ellipse cx="318" cy="174" rx="26" ry="7" fill={c.areiaLuz} />
      <path
        d="M44 168 l4 8 9 1 -6.500 6 1.500 9 -8 -4.500 -8 4.500 1.500 -9 -6.500 -6 9 -1 Z"
        fill={c.estrela}
        stroke={c.estrela}
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </>
  )
}

const CIDADE: Cores<
  | 'ceu'
  | 'lua'
  | 'cratera'
  | 'estrela'
  | 'longe'
  | 'perto'
  | 'janela'
  | 'apagada'
  | 'calcada'
  | 'rua'
> = {
  ceu: ['#8a8fd6', '#151a3a'],
  lua: ['#fff6d6', '#f7e7b0'],
  cratera: ['#f0e2b4', '#dfcb8c'],
  estrela: ['#e6e8ff', '#8f97d1'],
  longe: ['#737ac4', '#20274f'],
  perto: ['#545ba3', '#2f3769'],
  janela: ['#ffe08a', '#ffd166'],
  apagada: ['#6b72bb', '#414a84'],
  calcada: ['#b9bde8', '#4b5389'],
  rua: ['#a3a8dc', '#3c4477'],
}

const PREDIOS_LONGE = [
  [88, 78, 34],
  [124, 92, 30],
  [156, 84, 36],
  [196, 96, 30],
  [230, 80, 34],
]
const PREDIOS_PERTO = [
  [-8, 62, 50],
  [46, 88, 40],
  [268, 84, 42],
  [314, 54, 54],
]
const JANELAS: [number, number, boolean][] = [
  [8, 78, true],
  [24, 78, false],
  [8, 100, false],
  [24, 100, true],
  [8, 122, true],
  [58, 104, true],
  [58, 126, false],
  [70, 126, true],
  [280, 100, false],
  [294, 100, true],
  [280, 122, true],
  [326, 70, true],
  [342, 70, true],
  [326, 92, false],
  [342, 92, true],
  [326, 114, true],
]

function Cidade({ tema }: { tema: Tema }) {
  const c = pintar(CIDADE, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <circle cx="262" cy="40" r="22" fill={c.lua} />
      <circle cx="255" cy="35" r="4.500" fill={c.cratera} />
      <circle cx="269" cy="47" r="3" fill={c.cratera} />
      {[
        [96, 30],
        [150, 48],
        [206, 24],
        [70, 52],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="2" fill={c.estrela} />
      ))}
      {PREDIOS_LONGE.map(([x, y, l]) => (
        <rect key={x} x={x} y={y} width={l} height="90" rx="4" fill={c.longe} />
      ))}
      {PREDIOS_PERTO.map(([x, y, l]) => (
        <rect key={x} x={x} y={y} width={l} height="120" rx="5" fill={c.perto} />
      ))}
      {JANELAS.map(([x, y, acesa]) => (
        <rect
          key={`${x}-${y}`}
          x={x}
          y={y}
          width="9"
          height="12"
          rx="2"
          fill={acesa ? c.janela : c.apagada}
        />
      ))}
      <rect y="156" width="360" height="44" fill={c.rua} />
      <rect y="156" width="360" height="9" fill={c.calcada} />
    </>
  )
}

const CENARIOS: Record<string, (p: { tema: Tema }) => ReactElement> = {
  'cenario-parque': Parque,
  'cenario-praia': Praia,
  'cenario-cidade': Cidade,
}

export function temCenario(id?: string): id is string {
  return !!id && id in CENARIOS
}

export function DesenhoCenario({
  id,
  tema,
  className,
}: {
  id: string
  tema: Tema
  className?: string
}) {
  const Desenho = CENARIOS[id]
  return (
    <svg
      viewBox="0 0 360 200"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className={className}
    >
      <Desenho tema={tema} />
      <ellipse cx="180" cy="189" rx="50" ry="6" opacity={tema === 'claro' ? 0.16 : 0.32} />
    </svg>
  )
}

export function Cena({
  id,
  className,
  children,
}: {
  id: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('relative flex items-end justify-center overflow-hidden', className)}>
      <DesenhoCenario id={id} tema="claro" className="absolute inset-0 size-full dark:hidden" />
      <DesenhoCenario
        id={id}
        tema="escuro"
        className="absolute inset-0 hidden size-full dark:block"
      />
      {children}
    </div>
  )
}
