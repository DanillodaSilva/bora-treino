const I = {
  vermelho: 'var(--p-vermelho-700)',
  vermelhoEscuro: 'var(--p-vermelho-900)',
  azul: 'var(--p-azul-500)',
  azulEscuro: 'var(--p-azul-700)',
  verde: 'var(--p-verde-700)',
  verdeClaro: 'var(--p-verde-400)',
  preto: 'var(--p-zinco-850)',
  grafite: 'var(--p-zinco-600)',
  branco: 'var(--p-zinco-0)',
  cinza: 'var(--p-zinco-200)',
  laranja: 'var(--p-laranja-500)',
  ouro: 'var(--capi-ouro)',
  ouroEscuro: 'var(--p-ouro-700)',
  pelo: 'var(--capi-pelo)',
}

export const MANGAS: Record<string, string> = {
  'camiseta-azul': I.azul,
  'camiseta-bora': I.preto,
  jaqueta: I.laranja,
}

function Estrela({ x, y, r, cor }: { x: number; y: number; r: number; cor: string }) {
  const pontos = Array.from({ length: 10 }, (_, i) => {
    const raio = i % 2 ? r * 0.45 : r
    const a = (Math.PI / 5) * i - Math.PI / 2
    return `${(x + raio * Math.cos(a)).toFixed(2)},${(y + raio * Math.sin(a)).toFixed(2)}`
  })
  return <polygon points={pontos.join(' ')} fill={cor} />
}

export function ItemCostas({ id }: { id?: string }) {
  if (id === 'capa-heroi') {
    return (
      <g>
        <path d="M64 104 Q100 94 136 104 L158 178 Q100 190 42 178 Z" fill={I.vermelho} />
        <path
          d="M100 100 L100 186 M78 104 L66 182 M122 104 L134 182"
          stroke={I.vermelhoEscuro}
          strokeWidth="2"
          opacity="0.45"
          strokeLinecap="round"
        />
      </g>
    )
  }
  if (id !== 'mochila') return null
  return (
    <g>
      <path
        d="M86 98 Q100 84 114 98"
        stroke={I.vermelhoEscuro}
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />
      <rect x="44" y="96" width="112" height="64" rx="20" fill={I.vermelho} />
      <rect x="44" y="96" width="112" height="14" rx="7" fill={I.vermelhoEscuro} opacity="0.5" />
    </g>
  )
}

export function ItemAlcas({ id }: { id?: string }) {
  if (id === 'capa-heroi') {
    return (
      <g>
        {[74, 126].map((x) => (
          <g key={x}>
            <circle cx={x} cy="106" r="5.5" fill={I.ouro} stroke={I.ouroEscuro} strokeWidth="1.4" />
            <circle cx={x} cy="106" r="2" fill={I.ouroEscuro} opacity="0.5" />
          </g>
        ))}
      </g>
    )
  }
  if (id !== 'mochila') return null
  return (
    <g stroke={I.vermelhoEscuro} strokeLinecap="round" fill="none">
      <path d="M77 107 L74 152" strokeWidth="6" />
      <path d="M123 107 L126 152" strokeWidth="6" />
      <path d="M76 128 L124 128" strokeWidth="3" />
      <rect x="95" y="124.5" width="10" height="7" rx="2" fill={I.preto} stroke="none" />
    </g>
  )
}

function Camiseta({ cor, gola }: { cor: string; gola: string }) {
  return (
    <g clipPath="url(#capi-corpo)">
      <path d="M48 112 C70 101 130 101 152 112 L152 141 C126 148 74 148 48 141 Z" fill={cor} />
      <path d="M86 104 Q100 117 114 104" fill={I.pelo} />
      <path d="M85 104 Q100 119 115 104" stroke={gola} strokeWidth="3" fill="none" />
    </g>
  )
}

export function ItemCorpo({ id }: { id?: string }) {
  switch (id) {
    case 'regata-branca':
      return (
        <g clipPath="url(#capi-corpo)">
          <path
            d="M48 118 C70 104 130 104 152 118 L152 141 C126 148 74 148 48 141 Z"
            fill={I.branco}
          />
          <path d="M80 104 Q100 126 120 104" fill={I.pelo} />
          <path d="M79 104 Q100 128 121 104" stroke={I.cinza} strokeWidth="2.5" fill="none" />
          <path
            d="M48 140 C74 147 126 147 152 140"
            stroke={I.cinza}
            strokeWidth="2.5"
            fill="none"
          />
        </g>
      )
    case 'camiseta-azul':
      return <Camiseta cor={I.azul} gola={I.azulEscuro} />
    case 'jaqueta':
      return (
        <g>
          <Camiseta cor={I.laranja} gola={I.preto} />
          <g clipPath="url(#capi-corpo)">
            <path d="M100 110 L100 150" stroke={I.preto} strokeWidth="2.4" />
            <path d="M48 138 C74 145 126 145 152 138 L152 150 L48 150 Z" fill={I.preto} />
            <path
              d="M86 104 L96 116 M114 104 L104 116"
              stroke={I.preto}
              strokeWidth="3"
              strokeLinecap="round"
            />
            <rect x="98" y="118" width="4" height="7" rx="1.5" fill={I.cinza} />
          </g>
        </g>
      )
    case 'faixa-campea':
      return (
        <g clipPath="url(#capi-corpo)">
          <path d="M60 102 L76 100 L150 146 L132 152 Z" fill={I.vermelho} />
          <path
            d="M60 102 L132 152 M76 100 L150 146"
            stroke={I.ouro}
            strokeWidth="1.8"
            fill="none"
          />
          <Estrela x={104} y={127} r={6} cor={I.ouro} />
        </g>
      )
    case 'camiseta-bora':
      return (
        <g>
          <Camiseta cor={I.preto} gola={I.grafite} />
          <circle cx="100" cy="128" r="8" fill={I.laranja} />
          <path
            d="M97 123.5 h4 a2.4 2.4 0 0 1 0 4.5 a2.6 2.6 0 0 1 0 5 h-4 z"
            stroke={I.preto}
            strokeWidth="1.8"
            fill="none"
            strokeLinejoin="round"
          />
        </g>
      )
    default:
      return null
  }
}

export function ItemPescoco({ id }: { id?: string }) {
  if (id === 'medalha-ouro') {
    return (
      <g>
        <path
          d="M84 104 L96 122 M116 104 L104 122"
          stroke={I.vermelho}
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="100" cy="128" r="8.5" fill={I.ouro} stroke={I.ouroEscuro} strokeWidth="1.6" />
        <Estrela x={100} y={128} r={4.6} cor={I.branco} />
      </g>
    )
  }
  if (id === 'corrente') {
    return (
      <g fill="none" strokeLinecap="round">
        <path d="M74 106 Q100 130 126 106" stroke={I.ouroEscuro} strokeWidth="4.6" />
        <path
          d="M74 106 Q100 130 126 106"
          stroke={I.ouro}
          strokeWidth="3"
          strokeDasharray="3.6 2.2"
        />
        <rect
          x="96"
          y="117"
          width="8"
          height="10"
          rx="2"
          fill={I.ouro}
          stroke={I.ouroEscuro}
          strokeWidth="1.4"
        />
      </g>
    )
  }
  if (id !== 'fone') return null
  return (
    <g>
      <path
        d="M66 114 Q100 134 134 114"
        stroke={I.preto}
        strokeWidth="5"
        fill="none"
        strokeLinecap="round"
      />
      {[58, 128].map((x) => (
        <g key={x}>
          <rect x={x} y="99" width="14" height="22" rx="6" fill={I.preto} />
          <rect x={x + 3} y="104" width="8" height="12" rx="4" fill={I.vermelho} />
        </g>
      ))}
    </g>
  )
}

function Bone({ cor, escuro, paraTras }: { cor: string; escuro: string; paraTras: boolean }) {
  return (
    <g>
      <path d="M58 46 Q58 16 100 16 Q142 16 142 46 Z" fill={cor} />
      <path d="M100 17 L100 45" stroke={escuro} strokeWidth="1.6" opacity="0.6" />
      <path
        d="M80 20 Q74 32 74 45 M120 20 Q126 32 126 45"
        stroke={escuro}
        strokeWidth="1.4"
        fill="none"
        opacity="0.45"
      />
      <circle cx="100" cy="17.5" r="3" fill={escuro} />
      {paraTras ? (
        <g>
          <path d="M84 46 Q84 33 100 33 Q116 33 116 46 Z" fill={I.pelo} />
          <rect x="86" y="41" width="28" height="4" rx="2" fill={escuro} />
        </g>
      ) : (
        <path d="M64 44 Q100 36 136 44 Q138 51 128 52 Q100 47 72 52 Q62 51 64 44 Z" fill={escuro} />
      )}
    </g>
  )
}

export function ItemCabeca({ id }: { id?: string }) {
  switch (id) {
    case 'bone-vermelho':
      return <Bone cor={I.vermelho} escuro={I.vermelhoEscuro} paraTras={false} />
    case 'bone-para-tras':
      return <Bone cor={I.azul} escuro={I.azulEscuro} paraTras />
    case 'faixa-verde':
      return (
        <g>
          <g clipPath="url(#capi-cabeca)">
            <rect x="50" y="38" width="100" height="11" fill={I.verde} />
            <rect x="50" y="42.5" width="100" height="2" fill={I.branco} />
          </g>
          <path d="M142 42 l13 -5 l-2 9 z M142 45 l12 6 l-9 3 z" fill={I.verde} />
        </g>
      )
    case 'capacete-viking':
      return (
        <g>
          <path
            d="M62 34 Q44 30 44 8 Q52 24 66 26 Z"
            fill={I.branco}
            stroke={I.cinza}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M138 34 Q156 30 156 8 Q148 24 134 26 Z"
            fill={I.branco}
            stroke={I.cinza}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M60 46 Q60 14 100 14 Q140 14 140 46 Z" fill="var(--p-zinco-400)" />
          <path d="M100 15 L100 45" stroke={I.grafite} strokeWidth="5" opacity="0.5" />
          <rect x="58" y="39" width="84" height="9" rx="4" fill={I.ouroEscuro} />
          {[70, 85, 115, 130].map((x) => (
            <circle key={x} cx={x} cy="43.5" r="1.8" fill={I.ouro} />
          ))}
        </g>
      )
    case 'viseira':
      return (
        <g>
          <g clipPath="url(#capi-cabeca)">
            <rect x="50" y="36" width="100" height="10" fill={I.branco} />
            <rect x="50" y="40" width="100" height="2" fill={I.azul} />
          </g>
          <path
            d="M64 44 Q100 36 136 44 Q138 51 128 52 Q100 47 72 52 Q62 51 64 44 Z"
            fill={I.azul}
          />
        </g>
      )
    case 'coroa':
      return (
        <g>
          <path
            d="M76 33 L74 13 L88 24 L100 7 L112 24 L126 13 L124 33 Z"
            fill={I.ouro}
            stroke={I.ouroEscuro}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <rect x="75" y="28" width="50" height="6" rx="2" fill={I.ouroEscuro} opacity="0.35" />
          <circle cx="100" cy="21" r="3.2" fill={I.vermelho} />
          <circle cx="86" cy="27" r="2.4" fill={I.azul} />
          <circle cx="114" cy="27" r="2.4" fill={I.verde} />
        </g>
      )
    default:
      return null
  }
}

export function ItemRosto({ id }: { id?: string }) {
  switch (id) {
    case 'oculos-escuros':
      return (
        <g>
          <path
            d="M68 53 L57 49 M132 53 L143 49"
            stroke={I.preto}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M91 54 Q100 49 109 54" stroke={I.preto} strokeWidth="3" fill="none" />
          <rect x="67" y="47" width="25" height="16" rx="7" fill={I.preto} />
          <rect x="108" y="47" width="25" height="16" rx="7" fill={I.preto} />
          <path
            d="M72 51 l5 -2 M113 51 l5 -2"
            stroke={I.branco}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.55"
          />
        </g>
      )
    case 'oculos-neon':
      return (
        <g>
          <defs>
            <linearGradient id="capi-neon" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--p-verde-400)" />
              <stop offset="100%" stopColor="var(--p-azul-400)" />
            </linearGradient>
          </defs>
          <path
            d="M68 53 L57 49 M132 53 L143 49"
            stroke={I.laranja}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M91 54 Q100 49 109 54" stroke={I.laranja} strokeWidth="3" fill="none" />
          <rect
            x="66"
            y="46"
            width="27"
            height="17"
            rx="8"
            fill="url(#capi-neon)"
            stroke={I.laranja}
            strokeWidth="2.4"
          />
          <rect
            x="107"
            y="46"
            width="27"
            height="17"
            rx="8"
            fill="url(#capi-neon)"
            stroke={I.laranja}
            strokeWidth="2.4"
          />
          <path
            d="M72 51 l5 -2 M113 51 l5 -2"
            stroke={I.branco}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.8"
          />
        </g>
      )
    case 'oculos-esporte':
      return (
        <g>
          <defs>
            <linearGradient id="capi-espelho" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="var(--p-azul-400)" />
              <stop offset="100%" stopColor="var(--p-laranja-400)" />
            </linearGradient>
          </defs>
          <path
            d="M64 51 L56 48 M136 51 L144 48"
            stroke={I.preto}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M63 49 Q100 41 137 49 L135 59 Q118 66 100 60 Q82 66 65 59 Z"
            fill="url(#capi-espelho)"
            stroke={I.preto}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M72 51 l9 -2"
            stroke={I.branco}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      )
    default:
      return null
  }
}
