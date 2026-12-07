import { animate, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'

interface Props {
  valor: number
  formatar?: (n: number) => string
  duracao?: number
  className?: string
}

export function NumeroContando({
  valor,
  formatar = (n) => String(Math.round(n)),
  duracao = 0.5,
  className,
}: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const reduzido = useReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (reduzido) {
      el.textContent = formatar(valor)
      return
    }
    const controle = animate(0, valor, {
      duration: duracao,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (n) => {
        el.textContent = formatar(n)
      },
    })
    return () => controle.stop()
  }, [valor, formatar, duracao, reduzido])

  return (
    <span ref={ref} className={className}>
      {formatar(reduzido ? valor : 0)}
    </span>
  )
}
