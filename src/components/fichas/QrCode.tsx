import { useMemo } from 'react'
import { encode } from 'uqr'

const MARGEM = 4

export function QrCode({ texto, rotulo }: { texto: string; rotulo: string }) {
  const { lado, caminho } = useMemo(() => {
    const { data, size } = encode(texto, { ecc: 'M', border: MARGEM })
    const modulos = data.flatMap((linha, y) =>
      linha.flatMap((cheio, x) => (cheio ? `M${x} ${y}h1v1h-1z` : [])),
    )
    return { lado: size, caminho: modulos.join('') }
  }, [texto])
  return (
    <svg
      role="img"
      aria-label={rotulo}
      viewBox={`0 0 ${lado} ${lado}`}
      width={240}
      height={240}
      shapeRendering="crispEdges"
      className="rounded-campo"
    >
      <rect width={lado} height={lado} fill="#fff" />
      <path d={caminho} fill="#000" />
    </svg>
  )
}
