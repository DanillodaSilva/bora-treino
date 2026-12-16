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

const ACADEMIA: Cores<
  | 'parede'
  | 'rodape'
  | 'moldura'
  | 'espelho'
  | 'reflexo'
  | 'luz'
  | 'suporte'
  | 'barra'
  | 'peso'
  | 'pesoCor'
  | 'piso'
  | 'pisoLuz'
  | 'bola'
  | 'bolaLuz'
> = {
  parede: ['#f3dcc4', '#2b2a44'],
  rodape: ['#dfbf9f', '#3a3858'],
  moldura: ['#c99a70', '#4b4870'],
  espelho: ['#d6eaf2', '#3a4568'],
  reflexo: ['#e8f5fa', '#465278'],
  luz: ['#fff3d6', '#ffdf9a'],
  suporte: ['#7c8794', '#59607f'],
  barra: ['#b6bec8', '#7a819e'],
  peso: ['#4d5663', '#171a2e'],
  pesoCor: ['#e8743b', '#c8602f'],
  piso: ['#8b93a0', '#3b4160'],
  pisoLuz: ['#9ba3b0', '#474e70'],
  bola: ['#5aa9d6', '#33638f'],
  bolaLuz: ['#7cc0e4', '#4178a6'],
}

function Halter({
  x,
  y,
  cor,
  c,
}: {
  x: number
  y: number
  cor: string
  c: Record<string, string>
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="6" y="3" width="12" height="4" fill={c.barra} />
      <rect width="8" height="10" rx="2.500" fill={cor} />
      <rect x="16" width="8" height="10" rx="2.500" fill={cor} />
    </g>
  )
}

function Academia({ tema }: { tema: Tema }) {
  const c = pintar(ACADEMIA, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.parede} />
      <rect x="96" y="22" width="168" height="112" rx="10" fill={c.moldura} />
      <rect x="102" y="28" width="156" height="100" rx="6" fill={c.espelho} />
      <path d="M118 128 L158 28 H184 L144 128 Z" fill={c.reflexo} />
      <rect x="26" y="18" width="46" height="8" rx="4" fill={c.luz} />
      <rect x="288" y="18" width="46" height="8" rx="4" fill={c.luz} />
      <rect y="148" width="360" height="10" fill={c.rodape} />
      <rect y="156" width="360" height="44" fill={c.piso} />
      <ellipse cx="180" cy="189" rx="130" ry="14" fill={c.pisoLuz} />
      <g fill={c.suporte}>
        <rect x="268" y="82" width="7" height="88" rx="3.500" />
        <rect x="345" y="82" width="7" height="88" rx="3.500" />
        <rect x="268" y="102" width="84" height="6" rx="3" />
        <rect x="268" y="130" width="84" height="6" rx="3" />
        <rect x="268" y="156" width="84" height="6" rx="3" />
      </g>
      <Halter x={279} y={92} cor={c.pesoCor} c={c} />
      <Halter x={314} y={92} cor={c.pesoCor} c={c} />
      <Halter x={279} y={120} cor={c.peso} c={c} />
      <Halter x={314} y={120} cor={c.peso} c={c} />
      <Halter x={279} y={146} cor={c.peso} c={c} />
      <Halter x={314} y={146} cor={c.peso} c={c} />
      <circle cx="48" cy="146" r="28" fill={c.bola} />
      <circle cx="39" cy="136" r="9" fill={c.bolaLuz} />
    </>
  )
}

const LAGO: Cores<
  | 'ceu'
  | 'sol'
  | 'morro'
  | 'morroPerto'
  | 'agua'
  | 'brilho'
  | 'folha'
  | 'folhaLuz'
  | 'flor'
  | 'capim'
  | 'capimLuz'
  | 'taboa'
  | 'margem'
  | 'margemLuz'
> = {
  ceu: ['#d8f0f2', '#2b3560'],
  sol: ['#ffe08a', '#f3e6b8'],
  morro: ['#b4dcc0', '#35507a'],
  morroPerto: ['#93c9a4', '#2c4768'],
  agua: ['#74c3cf', '#27507a'],
  brilho: ['#a2dbe2', '#3d6b97'],
  folha: ['#4fa36a', '#2b6a63'],
  folhaLuz: ['#6bbb7e', '#3a7f72'],
  flor: ['#f7a8c0', '#c987b4'],
  capim: ['#3f8f58', '#1d4f4f'],
  capimLuz: ['#5dab66', '#2b6660'],
  taboa: ['#8a5a3c', '#5b4450'],
  margem: ['#9fce7c', '#335f58'],
  margemLuz: ['#b5dc92', '#407166'],
}

function Capim({ x, c, virado }: { x: number; c: Record<string, string>; virado?: boolean }) {
  return (
    <g transform={`translate(${x} 178)${virado ? ' scale(-1 1)' : ''}`}>
      <path d="M-4 0 Q-18 -44 -8 -84 Q0 -44 6 0 Z" fill={c.capim} />
      <path d="M8 0 Q8 -56 26 -98 Q26 -46 18 0 Z" fill={c.capimLuz} />
      <path d="M20 0 Q30 -34 48 -60 Q40 -26 30 0 Z" fill={c.capim} />
      <rect x="4" y="-86" width="3" height="86" rx="1.500" fill={c.capim} />
      <rect x="1" y="-108" width="9" height="28" rx="4.500" fill={c.taboa} />
    </g>
  )
}

function Lago({ tema }: { tema: Tema }) {
  const c = pintar(LAGO, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <circle cx="286" cy="42" r="20" fill={c.sol} />
      <ellipse cx="120" cy="112" rx="150" ry="54" fill={c.morro} />
      <ellipse cx="296" cy="116" rx="130" ry="40" fill={c.morroPerto} />
      <rect y="98" width="360" height="72" fill={c.agua} />
      <g fill={c.brilho}>
        <rect x="76" y="108" width="54" height="5" rx="2.500" />
        <rect x="226" y="112" width="62" height="5" rx="2.500" />
        <rect x="140" y="124" width="36" height="5" rx="2.500" />
      </g>
      <ellipse cx="92" cy="138" rx="26" ry="8" fill={c.folha} />
      <ellipse cx="90" cy="136" rx="20" ry="5" fill={c.folhaLuz} />
      <ellipse cx="272" cy="142" rx="30" ry="9" fill={c.folha} />
      <ellipse cx="270" cy="140" rx="23" ry="6" fill={c.folhaLuz} />
      <path
        d="M262 139 Q254 130 260 124 Q264 126 266 130 Q267 122 272 119 Q277 122 278 130 Q280 126 284 124 Q290 130 282 139 Z"
        fill={c.flor}
      />
      <path d="M0 162 Q90 150 180 158 T360 160 V200 H0 Z" fill={c.margem} />
      <ellipse cx="180" cy="189" rx="140" ry="15" fill={c.margemLuz} />
      <Capim x={22} c={c} />
      <Capim x={338} c={c} virado />
    </>
  )
}

const MONTANHA: Cores<
  | 'ceu'
  | 'nuvem'
  | 'longe'
  | 'pico'
  | 'neve'
  | 'neveSombra'
  | 'pinho'
  | 'pinhoLuz'
  | 'tronco'
  | 'chao'
  | 'chaoLuz'
  | 'pedra'
> = {
  ceu: ['#cbe6fb', '#272c58'],
  nuvem: ['#ffffff', '#3f4577'],
  longe: ['#a9bfdd', '#414a80'],
  pico: ['#8fa6cb', '#353d70'],
  neve: ['#ffffff', '#b9c3ea'],
  neveSombra: ['#e3edf9', '#97a3d4'],
  pinho: ['#3f8466', '#1b4450'],
  pinhoLuz: ['#549b78', '#28586a'],
  tronco: ['#7c5a44', '#3c3346'],
  chao: ['#d7e6f2', '#4d588f'],
  chaoLuz: ['#eef5fb', '#5c68a2'],
  pedra: ['#9fb0c8', '#3d4679'],
}

function Pinheiro({ x, y, c }: { x: number; y: number; c: Record<string, string> }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeWidth="6" strokeLinejoin="round">
      <rect x="-4" y="-10" width="8" height="16" rx="3" fill={c.tronco} />
      <path d="M0 -50 L24 -10 H-24 Z" fill={c.pinho} stroke={c.pinho} />
      <path d="M0 -76 L18 -40 H-18 Z" fill={c.pinhoLuz} stroke={c.pinhoLuz} />
    </g>
  )
}

function Montanha({ tema }: { tema: Tema }) {
  const c = pintar(MONTANHA, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <g fill={c.nuvem}>
        <rect x="18" y="34" width="62" height="16" rx="8" />
        <circle cx="42" cy="34" r="12" />
      </g>
      <g strokeWidth="8" strokeLinejoin="round">
        <path d="M180 46 L286 170 H74 Z" fill={c.longe} stroke={c.longe} />
        <path
          d="M180 46 L203 73 L190 82 L180 74 L168 83 L157 73 Z"
          fill={c.neveSombra}
          stroke={c.neveSombra}
        />
        <path d="M76 56 L168 170 H-16 Z" fill={c.pico} stroke={c.pico} />
        <path d="M76 56 L98 83 L86 92 L76 84 L64 93 L54 83 Z" fill={c.neve} stroke={c.neve} />
        <path d="M292 38 L396 170 H188 Z" fill={c.pico} stroke={c.pico} />
        <path d="M292 38 L316 68 L303 79 L292 70 L279 80 L268 68 Z" fill={c.neve} stroke={c.neve} />
      </g>
      <path d="M0 154 Q90 142 180 152 T360 150 V200 H0 Z" fill={c.chao} />
      <ellipse cx="180" cy="189" rx="140" ry="15" fill={c.chaoLuz} />
      <Pinheiro x={30} y={166} c={c} />
      <Pinheiro x={78} y={158} c={c} />
      <Pinheiro x={294} y={158} c={c} />
      <Pinheiro x={336} y={168} c={c} />
      <ellipse cx="262" cy="170" rx="13" ry="7" fill={c.pedra} />
    </>
  )
}

const ESPACO: Cores<
  | 'ceu'
  | 'faixa'
  | 'estrela'
  | 'planeta'
  | 'planetaLuz'
  | 'anel'
  | 'terra'
  | 'continente'
  | 'lua'
  | 'chao'
  | 'chaoLuz'
  | 'cratera'
  | 'bandeira'
  | 'haste'
> = {
  ceu: ['#8c84d8', '#14133a'],
  faixa: ['#9c95e2', '#1e1c4e'],
  estrela: ['#fff6d6', '#ece9ff'],
  planeta: ['#f4a56b', '#d9834f'],
  planetaLuz: ['#f9bd8c', '#e79c6b'],
  anel: ['#ffe3b8', '#f1c48e'],
  terra: ['#6cc0e8', '#3f8fc4'],
  continente: ['#86cf95', '#57a777'],
  lua: ['#cfc9f2', '#6f6ab0'],
  chao: ['#d8d4ee', '#54527f'],
  chaoLuz: ['#e7e4f6', '#646292'],
  cratera: ['#c0bbdf', '#454370'],
  bandeira: ['#f97316', '#f97316'],
  haste: ['#f4f2fb', '#b9b6da'],
}

const ESTRELAS = [
  [28, 88, 2],
  [104, 30, 2.5],
  [136, 66, 1.5],
  [172, 22, 2],
  [214, 48, 1.5],
  [238, 92, 2],
  [246, 18, 2.5],
  [342, 98, 2],
  [98, 112, 1.5],
]

function Espaco({ tema }: { tema: Tema }) {
  const c = pintar(ESPACO, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <path d="M0 96 Q120 40 360 62 V118 Q160 92 0 146 Z" fill={c.faixa} />
      {ESTRELAS.map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} fill={c.estrela} />
      ))}
      <circle cx="62" cy="56" r="25" fill={c.planeta} />
      <circle cx="54" cy="48" r="9" fill={c.planetaLuz} />
      <path
        d="M36 60 Q22 72 32 74 Q60 74 92 48 Q102 38 86 42"
        stroke={c.anel}
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="302" cy="54" r="30" fill={c.terra} />
      <path d="M286 34 Q304 28 308 40 Q300 52 288 48 Q280 42 286 34 Z" fill={c.continente} />
      <path d="M306 58 Q322 54 324 64 Q318 76 308 74 Q300 66 306 58 Z" fill={c.continente} />
      <circle cx="262" cy="104" r="8" fill={c.lua} />
      <path d="M0 160 Q80 142 180 154 T360 152 V200 H0 Z" fill={c.chao} />
      <ellipse cx="180" cy="189" rx="136" ry="14" fill={c.chaoLuz} />
      <ellipse cx="54" cy="170" rx="24" ry="7" fill={c.cratera} />
      <ellipse cx="98" cy="160" rx="10" ry="3" fill={c.cratera} />
      <ellipse cx="268" cy="164" rx="14" ry="4" fill={c.cratera} />
      <ellipse cx="334" cy="182" rx="22" ry="6" fill={c.cratera} />
      <rect x="308" y="108" width="4" height="56" rx="2" fill={c.haste} />
      <path d="M312 110 Q326 104 340 111 V130 Q326 124 312 130 Z" fill={c.bandeira} />
    </>
  )
}

const ESTADIO: Cores<
  | 'ceu'
  | 'poste'
  | 'refletor'
  | 'lampada'
  | 'cobertura'
  | 'arquibancada'
  | 'degrau'
  | 'torcida'
  | 'torcidaCor'
  | 'mureta'
  | 'grama'
  | 'pista'
  | 'raia'
> = {
  ceu: ['#bfe3f7', '#1c2148'],
  poste: ['#8793a6', '#4c547f'],
  refletor: ['#66728a', '#394069'],
  lampada: ['#fff7d9', '#ffe9a6'],
  cobertura: ['#e9eef5', '#5a6393'],
  arquibancada: ['#a8b7d4', '#343c6c'],
  degrau: ['#bac7e0', '#404a7d'],
  torcida: ['#8ea0c4', '#515c92'],
  torcidaCor: ['#f0b184', '#a66a5c'],
  mureta: ['#f4f6fa', '#6b74a6'],
  grama: ['#82c66f', '#2c5c4b'],
  pista: ['#d9784f', '#8a4a48'],
  raia: ['#f0b99c', '#b27a72'],
}

function Refletor({ x, c }: { x: number; c: Record<string, string> }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x="-3" y="30" width="6" height="90" fill={c.poste} />
      <rect x="-26" y="12" width="52" height="28" rx="6" fill={c.refletor} />
      {[-16, 0, 16].map((dx) => (
        <rect key={dx} x={dx - 6} y="18" width="12" height="16" rx="5" fill={c.lampada} />
      ))}
    </g>
  )
}

function Estadio({ tema }: { tema: Tema }) {
  const c = pintar(ESTADIO, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.ceu} />
      <Refletor x={40} c={c} />
      <Refletor x={320} c={c} />
      <path d="M0 62 Q180 92 360 62 V140 H0 Z" fill={c.arquibancada} />
      <path d="M0 58 Q180 88 360 58 V68 Q180 98 0 68 Z" fill={c.cobertura} />
      <path d="M0 92 Q180 116 360 92 V99 Q180 123 0 99 Z" fill={c.degrau} />
      <path d="M0 116 Q180 132 360 116 V122 Q180 138 0 122 Z" fill={c.degrau} />
      {[
        ['M8 86 Q52 95 100 99', c.torcida],
        ['M352 86 Q308 95 260 99', c.torcida],
        ['M14 110 Q56 118 100 122', c.torcidaCor],
        ['M346 110 Q304 118 260 122', c.torcidaCor],
      ].map(([d, cor]) => (
        <path
          key={d}
          d={d}
          stroke={cor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray="0.1 13"
          fill="none"
        />
      ))}
      <rect y="132" width="360" height="12" fill={c.mureta} />
      <rect y="142" width="360" height="20" fill={c.grama} />
      <path d="M0 158 Q180 150 360 158 V200 H0 Z" fill={c.pista} />
      <g stroke={c.raia} strokeWidth="2.500" fill="none">
        <path d="M0 168 Q180 160 360 168" />
        <path d="M0 181 Q180 173 360 181" />
        <path d="M0 195 Q180 187 360 195" />
      </g>
    </>
  )
}

const PODIO: Cores<
  'fundo' | 'luz' | 'chao' | 'laranja' | 'azul' | 'fio' | 'estrela' | 'topo' | 'frente' | 'lado'
> = {
  fundo: ['#e6def9', '#221d47'],
  luz: ['#f7f2ff', '#352d66'],
  chao: ['#cdbfee', '#2f2859'],
  laranja: ['#f58a3c', '#b8622f'],
  azul: ['#4f8fd9', '#37619e'],
  fio: ['#a99bd3', '#554a8c'],
  estrela: ['#ffffff', '#e9e3ff'],
  topo: ['#fff3d6', '#8d7f9f'],
  frente: ['#f0c66b', '#6a5c86'],
  lado: ['#e3b04d', '#574b73'],
}

function Faixa({ x, cor, c }: { x: number; cor: string; c: Record<string, string> }) {
  return (
    <g transform={`translate(${x} 44)`}>
      <rect x="-26" y="-4" width="52" height="6" rx="3" fill={c.fio} />
      <path d="M-22 0 H22 V92 L0 76 L-22 92 Z" fill={cor} />
      <path
        d="M0 22 l4.700 9.500 10.500 1.500 -7.600 7.400 1.800 10.400 -9.400 -4.900 -9.400 4.900 1.800 -10.400 -7.600 -7.400 10.500 -1.500 z"
        fill={c.estrela}
      />
    </g>
  )
}

function Podio({ tema }: { tema: Tema }) {
  const c = pintar(PODIO, tema)
  return (
    <>
      <rect width="360" height="200" fill={c.fundo} />
      <path d="M116 0 H170 L214 172 H52 Z" fill={c.luz} opacity="0.7" />
      <path d="M190 0 H244 L308 172 H146 Z" fill={c.luz} opacity="0.7" />
      <path d="M0 10 Q90 34 180 14 Q270 34 360 10" stroke={c.fio} strokeWidth="2.500" fill="none" />
      {[18, 62, 106, 254, 298, 342].map((x, i) => (
        <path
          key={x}
          d={`M${x - 10} ${[14, 21, 21, 21, 21, 14][i]} h20 l-10 17 z`}
          fill={i % 2 ? c.azul : c.laranja}
        />
      ))}
      <Faixa x={46} cor={c.laranja} c={c} />
      <Faixa x={314} cor={c.azul} c={c} />
      <rect y="166" width="360" height="34" fill={c.chao} />
      <path d="M26 180 H96 V200 H14 Z" fill={c.frente} />
      <path d="M264 180 H334 L346 200 H264 Z" fill={c.frente} />
      <path d="M26 180 H96 V187 H22 Z" fill={c.topo} />
      <path d="M264 180 H334 L338 187 H264 Z" fill={c.topo} />
      <path d="M98 168 H262 L276 193 H84 Z" fill={c.topo} />
      <path d="M84 193 H276 V200 H84 Z" fill={c.lado} />
    </>
  )
}

const CENARIOS: Record<string, (p: { tema: Tema }) => ReactElement> = {
  'cenario-parque': Parque,
  'cenario-academia': Academia,
  'cenario-praia': Praia,
  'cenario-lago': Lago,
  'cenario-montanha': Montanha,
  'cenario-cidade': Cidade,
  'cenario-espaco': Espaco,
  'cenario-estadio': Estadio,
  'cenario-podio': Podio,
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
