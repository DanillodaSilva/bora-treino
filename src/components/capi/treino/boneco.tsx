import { Cabeca, Boca, Corpo, Olhos, Orelha } from '../partes'
import { configDoEstagio } from '../estagios'
import { ANTEBRACO, BRACO, CANELA, CHAO, COXA } from './esqueleto'

const C = {
  pelo: 'var(--capi-pelo)',
  escuro: 'var(--capi-pelo-escuro)',
  barriga: 'var(--capi-barriga)',
  focinho: 'var(--capi-focinho)',
  nariz: 'var(--capi-nariz)',
  olho: 'var(--capi-olho)',
  bochecha: 'var(--capi-bochecha)',
  acessorio: 'var(--capi-acessorio)',
}

const CORPO =
  'M-22 -56 C-22 -66 -14 -71 -4 -71 C16 -71 29 -50 30 -25 C31 -4 22 13 3 14 C-12 15 -22 11 -22 -2 Z'

const CABECA =
  'M-24 -22 C-25 -40 -16 -47 -2 -47 L26 -45 C40 -44 47 -37 47 -26 L46 -12 C45 -2 38 1 28 1 L4 3 C-14 6 -24 0 -24 -22 Z'

const contorno = { stroke: C.escuro, strokeWidth: 1.6, strokeOpacity: 0.55 }

export function TroncoLado({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={CORPO} />
        </clipPath>
      </defs>
      <path d={CORPO} fill={C.pelo} />
      <ellipse cx="22" cy="-21" rx="17" ry="30" fill={C.barriga} clipPath={`url(#${id})`} />
    </g>
  )
}

export function CabecaLado({ id }: { id: string }) {
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <path d={CABECA} />
        </clipPath>
      </defs>
      <path d="M-22 -36 l-13 -6 l2 10 z M-22 -34 l-12 7 l9 3 z" fill={C.acessorio} />
      <ellipse cx="-12" cy="-45" rx="7" ry="6.5" fill={C.escuro} />
      <ellipse cx="-11.5" cy="-44" rx="3.4" ry="3.2" fill={C.focinho} />
      <path d={CABECA} fill={C.pelo} />
      <g clipPath={`url(#${id})`}>
        <rect x="20" y="-37" width="30" height="42" rx="13" fill={C.escuro} opacity="0.55" />
        <path d="M-30 -32 L26 -40.5 L26 -49 L-30 -40.5 Z" fill={C.acessorio} />
      </g>
      <ellipse cx="39" cy="-31" rx="7" ry="5.2" fill={C.focinho} />
      <ellipse cx="41" cy="-31.5" rx="2.4" ry="1.7" fill={C.nariz} />
      <path
        d="M27 -11 Q35 -6 42 -12"
        stroke={C.nariz}
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cx="7" cy="-16" rx="5.5" ry="3.6" fill={C.bochecha} opacity="0.75" />
      <circle cx="11" cy="-30" r="4" fill={C.olho} />
      <circle cx="12.4" cy="-31.4" r="1.4" fill="var(--p-zinco-0)" />
    </g>
  )
}

const cor = (longe?: boolean) => (longe ? C.escuro : C.pelo)
const traco = (longe?: boolean) => (longe ? undefined : contorno)

export function CoxaLado({ longe }: { longe?: boolean }) {
  return (
    <rect
      x="-12.5"
      y="-12"
      width="25"
      height={COXA + 22}
      rx="12.5"
      fill={cor(longe)}
      {...traco(longe)}
    />
  )
}

export function CanelaLado({ longe }: { longe?: boolean }) {
  return (
    <rect
      x="-9"
      y="-9"
      width="18"
      height={CANELA + 16}
      rx="9"
      fill={cor(longe)}
      {...traco(longe)}
    />
  )
}

export function PeLado() {
  return (
    <path
      d="M-10 2 C-10 -5 -2 -7 5 -4 C16 -1 25 1 25 7 C25 10 23 11 20 11 L-6 11 C-9 11 -10 8 -10 2 Z"
      fill={C.escuro}
      {...contorno}
    />
  )
}

export function BracoLado({ longe, medida = BRACO }: { longe?: boolean; medida?: number }) {
  return (
    <g>
      <rect
        x="-9.5"
        y="-9.5"
        width="19"
        height={medida + 18}
        rx="9.5"
        fill={cor(longe)}
        {...traco(longe)}
      />
      {!longe && (
        <path
          d="M-4 6 Q-7 12 -4 18"
          stroke={C.escuro}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

export function AntebracoLado({ longe, medida = ANTEBRACO }: { longe?: boolean; medida?: number }) {
  return (
    <g>
      <rect
        x="-8"
        y="-8"
        width="16"
        height={medida + 10}
        rx="8"
        fill={cor(longe)}
        {...traco(longe)}
      />
      {!longe && <rect x="-8.5" y={medida - 13} width="17" height="6" rx="2" fill={C.acessorio} />}
    </g>
  )
}

export function MaoLado() {
  return <circle r="8" fill={C.escuro} />
}

const CAPI = configDoEstagio(4)
const ESCALA = 0.78

export type Pernas = 'em-pe' | 'sentada' | 'penduradas'

export function CorpoFrente() {
  return (
    <g transform={`translate(-78 39.3) scale(${ESCALA})`}>
      <Corpo cfg={CAPI} />
    </g>
  )
}

export function CabecaFrente() {
  return (
    <g transform={`translate(-78 37) scale(${ESCALA})`}>
      <Orelha lado="esq" caida={false} />
      <Orelha lado="dir" caida={false} />
      <Cabeca cfg={CAPI} />
      <Olhos humor="feliz" olhar={0} />
      <Boca humor="feliz" />
    </g>
  )
}

function PeFrente({ y }: { y: number }) {
  return (
    <path
      d={`M-12 ${y} V${y - 6} C-12 ${y - 13} -7 ${y - 16} 0 ${y - 16} C7 ${y - 16} 12 ${y - 13} 12 ${y - 6} V${y} Z`}
      fill={C.escuro}
      strokeLinejoin="round"
      {...contorno}
    />
  )
}

export function PernasFrente({ tipo }: { tipo: Pernas }) {
  if (tipo === 'sentada')
    return (
      <g>
        {[-24, 24].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <rect x="-8" y="176" width="16" height="32" rx="8" fill={C.pelo} {...contorno} />
            <PeFrente y={CHAO} />
            <rect x="-13" y="166" width="26" height="25" rx="12.5" fill={C.pelo} {...contorno} />
          </g>
        ))}
      </g>
    )
  const fim = tipo === 'em-pe' ? CHAO : CHAO - 8
  return (
    <g>
      {[-17, 17].map((x) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="-11" y="162" width="22" height={fim - 168} rx="10" fill={C.pelo} {...contorno} />
          <PeFrente y={fim} />
        </g>
      ))}
    </g>
  )
}
