import { Minus, Plus } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useId, useState } from 'react'
import { mola } from '@/app/movimento'
import { cn } from '@/lib/utils'

interface Props {
  rotulo: string
  valor: number | null
  aoMudar: (valor: number | null) => void
  passo: number
  min: number
  max: number
  decimal?: boolean
  inicial?: number
  className?: string
}

function texto(valor: number | null, decimal: boolean): string {
  if (valor === null) return ''
  const n = String(valor).replace('-', '−')
  return decimal ? n.replace('.', ',') : n
}

function limitar(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(v * 100) / 100))
}

export function Stepper({
  rotulo,
  valor,
  aoMudar,
  passo,
  min,
  max,
  decimal = false,
  inicial,
  className,
}: Props) {
  const id = useId()
  const reduzido = useReducedMotion()
  const [rascunho, setRascunho] = useState<string | null>(null)
  const [direcao, setDirecao] = useState(1)

  function mudar(delta: number) {
    setDirecao(delta > 0 ? 1 : -1)
    setRascunho(null)
    if (valor === null) return aoMudar(limitar(inicial ?? min, min, max))
    aoMudar(limitar(valor + delta, min, max))
  }

  function confirmar(bruto: string) {
    setRascunho(null)
    const limpo = bruto.replace(',', '.').replace('−', '-').trim()
    if (limpo === '') return aoMudar(null)
    const n = Number(limpo)
    if (!Number.isFinite(n)) return
    aoMudar(limitar(decimal ? n : Math.round(n), min, max))
  }

  const negativo = min < 0
  const invalidos = negativo ? /[^\d.,\-−]/g : decimal ? /[^\d.,]/g : /\D/g

  const botao =
    'grid size-12 shrink-0 place-items-center rounded-botao text-foreground active:bg-border disabled:opacity-40'

  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <label htmlFor={id} className="text-micro text-muted-foreground">
        {rotulo}
      </label>
      <div className="flex items-center rounded-botao bg-card-2 has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={mola}
          className={botao}
          onClick={() => mudar(-passo)}
          disabled={valor !== null && valor <= min}
          aria-label={`Diminuir ${rotulo.toLowerCase()}`}
        >
          <Minus className="size-5" aria-hidden />
        </motion.button>
        <div className="relative h-12 min-w-0 flex-1 overflow-hidden">
          <input
            id={id}
            inputMode={negativo ? 'tel' : decimal ? 'decimal' : 'numeric'}
            autoComplete="off"
            enterKeyHint="done"
            value={rascunho ?? texto(valor, decimal)}
            placeholder="–"
            onFocus={(e) => {
              setRascunho(texto(valor, decimal))
              e.currentTarget.select()
            }}
            onChange={(e) => setRascunho(e.target.value.replace(invalidos, ''))}
            onBlur={(e) => confirmar(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className={cn(
              'tabular absolute inset-0 w-full bg-transparent text-center text-heading outline-none placeholder:text-muted-foreground',
              rascunho === null && 'text-transparent placeholder:text-transparent',
            )}
          />
          {rascunho === null && (
            <AnimatePresence initial={false}>
              <motion.span
                key={texto(valor, decimal)}
                aria-hidden
                className={cn(
                  'tabular pointer-events-none absolute inset-0 grid place-items-center text-heading',
                  valor === null && 'text-muted-foreground',
                )}
                initial={reduzido ? { opacity: 0 } : { y: 8 * direcao, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={reduzido ? { opacity: 0 } : { y: -8 * direcao, opacity: 0 }}
                transition={{ duration: 0.14 }}
              >
                {texto(valor, decimal) || '–'}
              </motion.span>
            </AnimatePresence>
          )}
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          transition={mola}
          className={botao}
          onClick={() => mudar(passo)}
          disabled={valor !== null && valor >= max}
          aria-label={`Aumentar ${rotulo.toLowerCase()}`}
        >
          <Plus className="size-5" aria-hidden />
        </motion.button>
      </div>
    </div>
  )
}
