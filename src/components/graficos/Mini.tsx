import { COR } from './tema'

interface Props {
  valores: number[]
  largura?: number
  altura?: number
}

export function Mini({ valores, largura = 72, altura = 28 }: Props) {
  if (valores.length < 2) return <span style={{ width: largura, height: altura }} aria-hidden />
  const min = Math.min(...valores)
  const max = Math.max(...valores)
  const faixa = max - min || 1
  const m = 5
  const pontos = valores.map((v, i) => [
    m + (i / (valores.length - 1)) * (largura - 2 * m),
    altura - m - ((v - min) / faixa) * (altura - 2 * m),
  ])
  const [ux, uy] = pontos[pontos.length - 1]
  return (
    <svg width={largura} height={altura} viewBox={`0 0 ${largura} ${altura}`} aria-hidden>
      <polyline
        points={pontos.map((p) => p.join(',')).join(' ')}
        fill="none"
        stroke={COR.serie1}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={ux} cy={uy} r={4} fill={COR.serie1} stroke={COR.superficie} strokeWidth={2} />
    </svg>
  )
}
