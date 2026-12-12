import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { DUR_RAPIDA } from '@/app/movimento'
import { Button } from '@/components/ui/button'
import { agora } from '@/dominio/datas'
import { SEGUNDOS_MAX } from '@/dominio/formatoSerie'
import { fmtTempo } from '@/dominio/formatos'
import { falaDoTempo } from '@/dominio/textoSerie'
import { cn } from '@/lib/utils'
import { manterTelaLigada } from '@/nativo/tela'
import { vibrar } from '@/nativo/vibrar'
import { lerCronometro, useCronometroSerie } from '@/store/cronometroSerie'

const RAIO = 70
const CIRCUNFERENCIA = 2 * Math.PI * RAIO
const INTERVALO_MS = 100
const MS_ABRIR = 320

interface Props {
  alvoSeg: number
  aoParar: (segundos: number) => void
  aoCancelar: () => void
}

export function CronometroSerie({ alvoSeg, aoParar, aoCancelar }: Props) {
  const reduzido = useReducedMotion()
  const inicioEm = useCronometroSerie((s) => s.inicioEm)
  const [instante, setInstante] = useState(() => agora().getTime())
  const caixa = useRef<HTMLDivElement>(null)
  const cancelar = useRef<HTMLButtonElement>(null)
  const pararRef = useRef(aoParar)
  const { contagem, ms, segundos } = lerCronometro(inicioEm, instante)
  const noAlvo = segundos >= alvoSeg
  const fim = segundos >= SEGUNDOS_MAX
  const avisado = useRef(noAlvo)

  useEffect(() => {
    pararRef.current = aoParar
  })

  useEffect(() => {
    const ler = () => setInstante(agora().getTime())
    const id = setInterval(ler, INTERVALO_MS)
    document.addEventListener('visibilitychange', ler)
    cancelar.current?.focus({ preventScroll: true })
    void manterTelaLigada(true)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', ler)
      void manterTelaLigada(false)
    }
  }, [])

  useEffect(() => {
    const behavior = reduzido ? 'auto' : 'smooth'
    const id = setTimeout(
      () => caixa.current?.scrollIntoView({ block: 'center', behavior }),
      MS_ABRIR,
    )
    return () => clearTimeout(id)
  }, [reduzido])

  useEffect(() => {
    if (contagem > 0) vibrar.serie()
  }, [contagem])

  useEffect(() => {
    if (noAlvo && !avisado.current) vibrar.fimDescanso()
    avisado.current = noAlvo
  }, [noAlvo])

  useEffect(() => {
    if (fim) pararRef.current(SEGUNDOS_MAX)
  }, [fim])

  const progresso = Math.min(1, ms / (alvoSeg * 1000))

  return (
    <div ref={caixa} className="flex flex-col items-center gap-3 px-1 pt-2 pb-3">
      <span role="status" className="sr-only">
        {noAlvo
          ? `Alvo atingido: ${falaDoTempo(alvoSeg)}`
          : contagem > 0
            ? `Alvo: ${falaDoTempo(alvoSeg)}`
            : 'Contando'}
      </span>
      <div className="relative grid size-40 place-items-center" aria-hidden>
        <svg viewBox="0 0 160 160" className="absolute inset-0 -rotate-90">
          <circle cx="80" cy="80" r={RAIO} fill="none" strokeWidth="10" className="stroke-border" />
          <circle
            cx="80"
            cy="80"
            r={RAIO}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            className={cn(
              noAlvo ? 'stroke-sucesso' : 'stroke-primary',
              !reduzido && 'transition-[stroke-dashoffset,stroke] duration-100 ease-linear',
              progresso === 0 && 'opacity-0',
            )}
            strokeDasharray={CIRCUNFERENCIA}
            strokeDashoffset={CIRCUNFERENCIA * (1 - progresso)}
          />
        </svg>
        <div className="flex flex-col items-center">
          {contagem > 0 ? (
            <motion.span
              key={contagem}
              className="tabular text-display text-accent-text"
              initial={reduzido ? false : { opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: DUR_RAPIDA, ease: 'easeOut' }}
            >
              {contagem}
            </motion.span>
          ) : (
            <span className="tabular text-display">{fmtTempo(segundos)}</span>
          )}
          <span
            className={cn(
              'tabular flex items-center gap-1 text-label',
              noAlvo ? 'text-sucesso' : 'text-muted-foreground',
            )}
          >
            {noAlvo && <Check className="size-4" strokeWidth={3} />}
            Alvo: {fmtTempo(alvoSeg)}
          </span>
        </div>
      </div>
      <div className="grid w-full max-w-xs grid-cols-2 gap-2">
        <Button ref={cancelar} variant="secondary" onClick={aoCancelar}>
          Cancelar
        </Button>
        <Button disabled={contagem > 0} onClick={() => aoParar(Math.max(1, segundos))}>
          Parar
        </Button>
      </div>
    </div>
  )
}
