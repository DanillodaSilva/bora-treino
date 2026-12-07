import { motion, useReducedMotion } from 'motion/react'

const PARTICULAS = Array.from({ length: 12 }, (_, i) => {
  const angulo = (i / 12) * Math.PI * 2
  const raio = 34 + (i % 3) * 8
  return { x: Math.cos(angulo) * raio, y: Math.sin(angulo) * raio, tamanho: 4 + (i % 2) * 2 }
})

export function Explosao() {
  const reduzido = useReducedMotion()
  if (reduzido) return null
  return (
    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
      {PARTICULAS.map((p, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-capi-ouro"
          style={{ width: p.tamanho, height: p.tamanho }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.6 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
      ))}
    </span>
  )
}
