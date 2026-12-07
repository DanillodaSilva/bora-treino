import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { DUR_RAPIDA, mola, molaSuave } from '@/app/movimento'
import { agora } from '@/dominio/datas'
import { vibrar } from '@/nativo/vibrar'
import { useDescanso } from '@/store/descanso'

const RAIO = 17
const CIRCUNFERENCIA = 2 * Math.PI * RAIO

function mmss(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

export function CronometroDescanso({ sessaoId }: { sessaoId: string }) {
  const { fimEm, totalSeg, somar, encerrar } = useDescanso()
  const dono = useDescanso((s) => s.sessaoId)
  const reduzido = useReducedMotion()
  const [instante, setInstante] = useState(() => agora().getTime())
  const [pulsando, setPulsando] = useState(false)

  useEffect(() => {
    const estado = useDescanso.getState()
    if (estado.fimEm !== null && estado.fimEm <= agora().getTime()) estado.encerrar()
  }, [])

  useEffect(() => {
    let saida: ReturnType<typeof setTimeout> | undefined
    const id = setInterval(() => {
      const t = agora().getTime()
      setInstante(t)
      const estado = useDescanso.getState()
      if (estado.fimEm !== null && t >= estado.fimEm && saida === undefined) {
        vibrar.fimDescanso()
        setPulsando(true)
        saida = setTimeout(() => {
          setPulsando(false)
          useDescanso.getState().encerrar()
          saida = undefined
        }, 450)
      }
    }, 250)
    return () => {
      clearInterval(id)
      if (saida) clearTimeout(saida)
    }
  }, [])

  const ativo = fimEm !== null && dono === sessaoId
  const restante = ativo ? Math.max(0, fimEm - instante) : 0
  const progresso = totalSeg > 0 ? Math.min(1, restante / (totalSeg * 1000)) : 0

  return (
    <AnimatePresence>
      {ativo && (
        <motion.div
          role="timer"
          aria-label={`Descanso: faltam ${mmss(restante)}`}
          className="fixed inset-x-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 mx-auto flex max-w-sm touch-none items-center gap-3 rounded-full bg-foreground py-2 pr-2 pl-2.5 text-background shadow-xl"
          initial={reduzido ? { opacity: 0 } : { y: 96, opacity: 0 }}
          animate={
            pulsando && !reduzido
              ? { y: 0, opacity: 1, scale: [1, 1.06, 1] }
              : { y: 0, opacity: 1, scale: 1 }
          }
          exit={reduzido ? { opacity: 0 } : { y: 96, opacity: 0 }}
          transition={reduzido ? { duration: DUR_RAPIDA } : molaSuave}
          drag={reduzido ? false : 'y'}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.6 }}
          onDragEnd={(_, info) => {
            if (info.offset.y > 40 || info.velocity.y > 400) encerrar()
          }}
        >
          <svg viewBox="0 0 40 40" className="size-10 shrink-0 -rotate-90" aria-hidden>
            <circle
              cx="20"
              cy="20"
              r={RAIO}
              fill="none"
              strokeWidth="4"
              className="stroke-background/20"
            />
            <circle
              cx="20"
              cy="20"
              r={RAIO}
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              className="stroke-primary transition-[stroke-dashoffset] duration-250 ease-linear"
              strokeDasharray={CIRCUNFERENCIA}
              strokeDashoffset={CIRCUNFERENCIA * (1 - progresso)}
            />
          </svg>
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-micro opacity-70">Descanso</p>
            <p className="tabular text-heading">{mmss(restante)}</p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={mola}
            onClick={() => somar(15)}
            className="tabular h-12 rounded-full bg-background/15 px-4 text-label"
          >
            +15 s
          </motion.button>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            transition={mola}
            onClick={encerrar}
            className="h-12 rounded-full bg-background px-4 text-label text-foreground"
          >
            Pular
          </motion.button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
