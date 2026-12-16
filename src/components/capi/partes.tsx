import type { ReactNode } from 'react'
import type { Humor } from '@/tipos'
import type { ConfigEstagio } from './estagios'

const C = {
  pelo: 'var(--capi-pelo)',
  peloEscuro: 'var(--capi-pelo-escuro)',
  barriga: 'var(--capi-barriga)',
  focinho: 'var(--capi-focinho)',
  nariz: 'var(--capi-nariz)',
  olho: 'var(--capi-olho)',
  bochecha: 'var(--capi-bochecha)',
  acessorio: 'var(--capi-acessorio)',
  ouro: 'var(--capi-ouro)',
}

export function Aura() {
  return (
    <g>
      <defs>
        <radialGradient id="capi-aura" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="var(--capi-ouro)" stopOpacity="0.45" />
          <stop offset="70%" stopColor="var(--capi-ouro)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--capi-ouro)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="112" r="92" fill="url(#capi-aura)" />
    </g>
  )
}

export function Pernas({ cfg }: { cfg: ConfigEstagio }) {
  return (
    <g>
      <rect x="70" y="164" width="22" height="27" rx="10" fill={C.peloEscuro} />
      <rect x="108" y="164" width="22" height="27" rx="10" fill={C.peloEscuro} />
      {cfg.tenis && (
        <g>
          <rect
            x="64"
            y="179"
            width="32"
            height="14"
            rx="7"
            fill="var(--p-zinco-0)"
            stroke={C.nariz}
            strokeWidth="1.5"
          />
          <rect
            x="104"
            y="179"
            width="32"
            height="14"
            rx="7"
            fill="var(--p-zinco-0)"
            stroke={C.nariz}
            strokeWidth="1.5"
          />
          <rect x="64" y="187" width="32" height="6" rx="3" fill={C.acessorio} />
          <rect x="104" y="187" width="32" height="6" rx="3" fill={C.acessorio} />
          <path
            d="M72 183h10M112 183h10"
            stroke={C.nariz}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      )}
    </g>
  )
}

export function Corpo({ cfg, roupa }: { cfg: ConfigEstagio; roupa?: ReactNode }) {
  return (
    <g>
      <defs>
        <clipPath id="capi-corpo">
          <ellipse cx="100" cy="140" rx="50" ry="45" />
        </clipPath>
      </defs>
      <ellipse cx="100" cy="140" rx="50" ry="45" fill={C.pelo} />
      {cfg.ombro > 0 && (
        <g fill={C.pelo}>
          <ellipse cx={62 - cfg.ombro} cy="122" rx={13 + cfg.ombro / 2} ry="12" />
          <ellipse cx={138 + cfg.ombro} cy="122" rx={13 + cfg.ombro / 2} ry="12" />
        </g>
      )}
      <ellipse cx="100" cy="149" rx="31" ry="30" fill={C.barriga} />
      {cfg.regata && (
        <g clipPath="url(#capi-corpo)">
          <path
            d="M48 118 C70 104 130 104 152 118 L152 140 C126 147 74 147 48 140 Z"
            fill={C.acessorio}
          />
          <path d="M84 106 Q100 122 116 106" fill={C.pelo} />
          {cfg.aura && (
            <path
              d="M48 139 C74 146 126 146 152 139"
              stroke={C.ouro}
              strokeWidth="2.5"
              fill="none"
            />
          )}
        </g>
      )}
      {cfg.gomos && (
        <g fill={C.peloEscuro} opacity="0.32">
          {[146, 156, 166].map((y) => (
            <g key={y}>
              <rect x="88" y={y} width="10.5" height="8" rx="3.5" />
              <rect x="101.5" y={y} width="10.5" height="8" rx="3.5" />
            </g>
          ))}
        </g>
      )}
      {roupa}
      {cfg.cinto && (
        <g>
          <g clipPath="url(#capi-corpo)">
            <rect x="48" y="171" width="104" height="9" fill={C.nariz} />
          </g>
          <rect x="91" y="168.5" width="18" height="14" rx="3" fill={C.ouro} />
          <rect x="95.5" y="172.5" width="9" height="6" rx="1.5" fill={C.nariz} />
        </g>
      )}
      {cfg.medalha && (
        <g>
          <path
            d="M88 104 L100 128 L112 104"
            stroke={C.acessorio}
            strokeWidth="5"
            fill="none"
            strokeLinejoin="round"
          />
          <circle
            cx="100"
            cy="132"
            r="9"
            fill={C.ouro}
            stroke="var(--p-ouro-700)"
            strokeWidth="1.5"
          />
          <path
            d="M100 127.5l1.4 2.9 3.1.4-2.3 2.2.6 3.1-2.8-1.5-2.8 1.5.6-3.1-2.3-2.2 3.1-.4z"
            fill="var(--p-ouro-700)"
          />
        </g>
      )}
    </g>
  )
}

export type ItemMao = 'halter' | 'halter-ouro' | 'garrafa' | 'garrafinha' | null

export function Braco({
  cfg,
  lado,
  item,
  flexionado,
  manga,
  munhequeira = false,
  luva,
}: {
  cfg: ConfigEstagio
  lado: 'esq' | 'dir'
  item: ItemMao
  flexionado: boolean
  manga?: string
  munhequeira?: boolean
  luva?: string
}) {
  const s = lado === 'esq' ? 1 : -1
  const mao = flexionado ? { x: -22 * s, y: 26 } : { x: 0, y: 36 }
  const corMunhequeira = cfg.aura ? C.ouro : C.acessorio
  return (
    <g>
      <rect x="-70" y="-70" width="140" height="140" fill="none" />
      {flexionado ? (
        <g>
          <rect x="-9" y="-4" width="18" height="34" rx="9" fill={C.pelo} />
          <rect x={s > 0 ? -26 : -4} y="17" width="30" height="18" rx="9" fill={C.pelo} />
          <ellipse cx={-6 * s} cy="12" rx="10" ry="9" fill={C.pelo} />
          {cfg.linhas && (
            <path
              d={`M${-11 * s} 7 Q${-14 * s} 12 ${-11 * s} 17`}
              stroke={C.peloEscuro}
              strokeWidth="1.6"
              fill="none"
              strokeLinecap="round"
            />
          )}
          {cfg.munhequeiras && (
            <rect
              x={s > 0 ? -18 : 12}
              y="16.5"
              width="6"
              height="19"
              rx="2"
              fill={corMunhequeira}
            />
          )}
        </g>
      ) : (
        <g>
          <rect x="-9" y="-4" width="18" height="40" rx="9" fill={C.pelo} />
          {cfg.linhas && (
            <path
              d={`M${-3 * s} 8 Q${-7 * s} 14 ${-3 * s} 20`}
              stroke={C.peloEscuro}
              strokeWidth="1.6"
              fill="none"
              strokeLinecap="round"
            />
          )}
          {cfg.munhequeiras && (
            <rect x="-9.5" y="25" width="19" height="6" rx="2" fill={corMunhequeira} />
          )}
        </g>
      )}
      {munhequeira &&
        (flexionado ? (
          <g>
            <rect
              x={s > 0 ? -19 : 11}
              y="15.5"
              width="8"
              height="21"
              rx="2.5"
              fill="var(--p-vermelho-700)"
            />
            <rect x={s > 0 ? -16 : 14} y="15.5" width="2" height="21" fill="var(--p-zinco-0)" />
          </g>
        ) : (
          <g>
            <rect x="-10" y="24" width="20" height="8" rx="2.5" fill="var(--p-vermelho-700)" />
            <rect x="-10" y="27" width="20" height="2" fill="var(--p-zinco-0)" />
          </g>
        ))}
      {manga && <rect x="-11" y="-8" width="22" height="17" rx="8" fill={manga} />}
      <circle cx={mao.x} cy={mao.y} r="7.5" fill={C.peloEscuro} />
      {luva && (
        <g transform={`translate(${mao.x} ${mao.y}) rotate(${flexionado ? 90 * s : 0})`}>
          <rect x="-10" y="-13" width="20" height="7" rx="2.5" fill="var(--p-zinco-0)" />
          <circle r="9.5" fill={luva} />
          <circle cx={7 * s} cy="-3" r="4.2" fill={luva} />
          <path
            d="M-5 4.500 Q0 7.500 5 4.500"
            stroke="var(--p-zinco-0)"
            strokeWidth="1.8"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}
      {(item === 'halter' || item === 'halter-ouro') && (
        <g
          transform={`translate(${mao.x} ${mao.y + (flexionado ? 0 : 2)}) rotate(${flexionado ? 90 : 0})`}
        >
          <rect
            x="-13"
            y="-1.6"
            width="26"
            height="3.2"
            rx="1.6"
            fill={item === 'halter-ouro' ? 'var(--p-ouro-700)' : 'var(--p-zinco-400)'}
          />
          <rect
            x="-16"
            y="-6"
            width="5"
            height="12"
            rx="1.5"
            fill={cfg.aura || item === 'halter-ouro' ? C.ouro : 'var(--p-zinco-600)'}
          />
          <rect
            x="11"
            y="-6"
            width="5"
            height="12"
            rx="1.5"
            fill={cfg.aura || item === 'halter-ouro' ? C.ouro : 'var(--p-zinco-600)'}
          />
        </g>
      )}
      {item === 'garrafinha' && (
        <g transform={`translate(${mao.x} ${mao.y - 6})`}>
          <rect x="-6.5" y="0" width="13" height="23" rx="5" fill="var(--p-verde-700)" />
          <rect x="-6.5" y="8" width="13" height="5" fill="var(--p-zinco-0)" opacity="0.85" />
          <rect x="-4" y="-4" width="8" height="5" rx="1.5" fill="var(--p-zinco-850)" />
          <rect x="-1.2" y="-8" width="2.4" height="5" rx="1.2" fill="var(--p-zinco-850)" />
        </g>
      )}
      {item === 'garrafa' && (
        <g transform={`translate(${mao.x} ${mao.y - 6})`}>
          <rect
            x="-6"
            y="0"
            width="12"
            height="22"
            rx="4"
            fill="var(--p-azul-400)"
            opacity="0.85"
          />
          <rect x="-4" y="-4" width="8" height="5" rx="1.5" fill="var(--p-azul-700)" />
          <rect x="-6" y="9" width="12" height="4" fill="var(--p-zinco-0)" opacity="0.6" />
        </g>
      )}
    </g>
  )
}

export function Orelha({ lado, caida }: { lado: 'esq' | 'dir'; caida: boolean }) {
  const cx = lado === 'esq' ? 63 : 137
  const giro = caida ? (lado === 'esq' ? -38 : 38) : 0
  return (
    <g transform={`rotate(${giro} ${cx} 40)`}>
      <ellipse cx={cx} cy="31" rx="11" ry="10" fill={C.peloEscuro} />
      <ellipse cx={cx} cy="32" rx="5.5" ry="5" fill={C.focinho} />
    </g>
  )
}

export function Cabeca({ cfg, semFaixa = false }: { cfg: ConfigEstagio; semFaixa?: boolean }) {
  return (
    <g>
      <defs>
        <clipPath id="capi-cabeca">
          <rect x="56" y="27" width="88" height="86" rx="36" />
        </clipPath>
      </defs>
      <rect x="56" y="27" width="88" height="86" rx="36" fill={C.pelo} />
      <rect x="68" y="66" width="64" height="44" rx="21" fill={C.peloEscuro} opacity="0.55" />
      <ellipse cx="100" cy="78" rx="19" ry="8.5" fill={C.focinho} />
      <ellipse cx="91.5" cy="78.5" rx="4" ry="2.6" fill={C.nariz} />
      <ellipse cx="108.5" cy="78.5" rx="4" ry="2.6" fill={C.nariz} />
      <ellipse cx="68" cy="80" rx="7.5" ry="4.8" fill={C.bochecha} opacity="0.75" />
      <ellipse cx="132" cy="80" rx="7.5" ry="4.8" fill={C.bochecha} opacity="0.75" />
      {cfg.faixa && !semFaixa && (
        <g>
          <g clipPath="url(#capi-cabeca)">
            <rect x="50" y="39" width="100" height="9" fill={C.acessorio} />
            {cfg.aura && <rect x="50" y="42.5" width="100" height="2" fill={C.ouro} />}
          </g>
          <path d="M142 42 l13 -5 l-2 9 z M142 45 l12 6 l-9 3 z" fill={C.acessorio} />
        </g>
      )}
    </g>
  )
}

export function AuraEmbalada() {
  return (
    <g>
      <defs>
        <radialGradient id="capi-embalada" cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor="var(--p-laranja-500)" stopOpacity="1" />
          <stop offset="65%" stopColor="var(--p-laranja-500)" stopOpacity="0.35" />
          <stop offset="100%" stopColor="var(--p-laranja-500)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="100" cy="112" r="94" fill="url(#capi-embalada)" />
    </g>
  )
}

export function Sobrancelhas() {
  return (
    <g stroke={C.olho} strokeWidth="2.4" fill="none" strokeLinecap="round">
      <path d="M73 45 Q80 40.5 87 44" />
      <path d="M113 44 Q120 40.5 127 45" />
    </g>
  )
}

export function Olhos({ humor, olhar }: { humor: Humor; olhar: number }) {
  if (humor === 'recorde') {
    return (
      <g stroke={C.olho} strokeWidth="2.8" fill="none" strokeLinecap="round">
        <path d="M74 58 Q80 50 86 58" />
        <path d="M114 58 Q120 50 126 58" />
      </g>
    )
  }
  if (humor === 'dormindo') {
    return (
      <g stroke={C.olho} strokeWidth="2.6" fill="none" strokeLinecap="round">
        <path d="M74 57 Q80 61 86 57" />
        <path d="M114 57 Q120 61 126 57" />
      </g>
    )
  }
  return (
    <g>
      {[80, 120].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={56 + olhar} r="5.4" fill={C.olho} />
          <circle cx={cx + 1.8} cy={54.2 + olhar} r="1.9" fill="var(--p-zinco-0)" />
        </g>
      ))}
    </g>
  )
}

export function Boca({ humor }: { humor: Humor }) {
  const traco = { stroke: C.nariz, strokeWidth: 2.4, fill: 'none', strokeLinecap: 'round' as const }
  switch (humor) {
    case 'comemorando':
    case 'recorde':
      return <path d="M90 90 Q100 104 110 90 Z" fill={C.nariz} />
    case 'voltou':
      return <path d="M89 89 Q100 101 111 89" {...traco} />
    case 'embalada':
      return <path d="M91 91 Q102 98 111 88" {...traco} />
    case 'saudade':
      return <path d="M92 96 Q100 90 108 96" {...traco} />
    case 'dormindo':
      return <ellipse cx="100" cy="93" rx="3" ry="2.4" fill={C.nariz} />
    case 'descanso':
      return <path d="M94 92 Q100 95 106 92" {...traco} />
    default:
      return <path d="M91 90 Q100 99 109 90" {...traco} />
  }
}

export function Gota() {
  return <path d="M146 52 q6 9 0 13 q-6 -4 0 -13 z" fill="var(--p-azul-400)" opacity="0.9" />
}

export function Brilho({ x, y, r = 7 }: { x: number; y: number; r?: number }) {
  return (
    <path
      d={`M${x} ${y - r} Q${x + r * 0.2} ${y - r * 0.2} ${x + r} ${y} Q${x + r * 0.2} ${y + r * 0.2} ${x} ${y + r} Q${x - r * 0.2} ${y + r * 0.2} ${x - r} ${y} Q${x - r * 0.2} ${y - r * 0.2} ${x} ${y - r} Z`}
      fill={C.ouro}
    />
  )
}

export function Coracao({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 4 C-6 -2 -10 4 -4 9 L0 12 L4 9 C10 4 6 -2 0 4 Z"
      fill="var(--capi-bochecha)"
    />
  )
}
