import { Sparkles, Trash2, Smartphone } from 'lucide-react'
import {
  animate,
  AnimatePresence,
  motion,
  useDragControls,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import { useRef, useState } from 'react'
import { mola, molaSuave } from '@/app/movimento'
import { marcarSerie } from '@/db/repositorios'
import {
  cargaDaSerie,
  fmtNaUnidade,
  KG,
  PLACAS_MAX,
  rotuloUnidade,
  valorNaUnidade,
} from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import { vibrar } from '@/nativo/vibrar'
import type { ConfigUnidade, Serie } from '@/tipos'
import { Explosao } from './Explosao'
import { Stepper } from './Stepper'

const LARGURA_APAGAR = 112

interface Props {
  serie: Serie
  numero: number
  incrementoKg: number
  config?: ConfigUnidade
  aberta: boolean
  recorde?: boolean
  peloVolume?: boolean
  explosao?: number
  aoAlternar: () => void
  aoMudar: (parcial: Pick<Partial<Serie>, 'cargaKg' | 'placas' | 'reps'>) => void
  aoMarcada?: (feita: boolean) => void
  aoApagar: () => void
}

export function LinhaSerie({
  serie,
  numero,
  incrementoKg,
  config = KG,
  aberta,
  recorde = false,
  peloVolume = false,
  explosao = 0,
  aoAlternar,
  aoMudar,
  aoMarcada,
  aoApagar,
}: Props) {
  const reduzido = useReducedMotion()
  const controles = useDragControls()
  const x = useMotionValue(0)
  const opacidadeApagar = useTransform(x, [-24, -1], [1, 0])
  const caixa = useRef<HTMLDivElement>(null)
  const [revelada, setRevelada] = useState(false)

  async function marcar() {
    const feita = !serie.feita
    await marcarSerie(serie.id, feita)
    if (feita) vibrar.serie()
    aoMarcada?.(feita)
  }

  function fechar() {
    setRevelada(false)
    animate(x, 0, mola)
  }

  const placas = config.unidade === 'placa'
  const valorCarga = valorNaUnidade(serie, config.unidade)
  const carga =
    valorCarga === null
      ? `– ${rotuloUnidade(config.unidade)}`
      : fmtNaUnidade(config.unidade)(valorCarga)
  const reps = serie.reps === null ? '–' : serie.reps

  return (
    <div className="relative overflow-hidden rounded-campo">
      <motion.button
        type="button"
        tabIndex={-1}
        aria-hidden
        onClick={aoApagar}
        className="absolute inset-y-0 right-0 flex items-center justify-center gap-1.5 bg-perigo text-label text-card"
        style={{ width: LARGURA_APAGAR, opacity: opacidadeApagar }}
      >
        <Trash2 className="size-4" />
        Apagar série
      </motion.button>
      <motion.div
        ref={caixa}
        style={{ x }}
        drag={reduzido ? false : 'x'}
        dragListener={false}
        dragControls={controles}
        dragDirectionLock
        dragConstraints={{ left: -LARGURA_APAGAR * 2, right: 0 }}
        dragElastic={{ left: 0.2, right: 0 }}
        onDragEnd={() => {
          const largura = caixa.current?.offsetWidth ?? 320
          if (x.get() < -largura * 0.4 || x.get() < -LARGURA_APAGAR * 0.9) {
            setRevelada(true)
            animate(x, -LARGURA_APAGAR, mola)
          } else fechar()
        }}
        className={cn(
          'relative bg-card transition-colors duration-200',
          serie.feita && 'bg-[color-mix(in_oklab,var(--sucesso)_10%,var(--card))]',
        )}
      >
        <div
          className="flex min-h-14 touch-pan-y items-center gap-2 pl-1"
          onPointerDown={(e) => controles.start(e)}
        >
          <span
            className={cn(
              'tabular grid size-7 shrink-0 place-items-center rounded-full text-label',
              serie.feita ? 'text-sucesso' : 'text-muted-foreground',
            )}
          >
            {numero}
          </span>
          <button
            type="button"
            onClick={revelada ? fechar : aoAlternar}
            aria-expanded={aberta}
            aria-label={`Série ${numero}: ${carga}, ${reps} repetições. ${aberta ? 'Fechar ajuste' : 'Ajustar'}`}
            className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-botao px-1 text-left"
          >
            <span className="tabular truncate text-heading">{carga}</span>
            <span className="tabular shrink-0 text-body text-muted-foreground">× {reps}</span>
          </button>
          <AnimatePresence>
            {recorde && (
              <motion.span
                className="relative inline-flex shrink-0 items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--capi-ouro)_22%,var(--card))] px-2 py-1 text-micro text-recorde"
                initial={reduzido ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduzido ? { duration: 0.15 } : mola}
              >
                <Sparkles className="size-3.5" aria-hidden />
                Recorde!
              </motion.span>
            )}
          </AnimatePresence>
          <AnimatePresence>
            {peloVolume && (
              <motion.span
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-card-2 px-2 py-1 text-micro text-muted-foreground"
                initial={reduzido ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduzido ? { duration: 0.15 } : mola}
              >
                <Smartphone className="size-3.5" aria-hidden />
                pelo atalho
              </motion.span>
            )}
          </AnimatePresence>
          <motion.button
            type="button"
            whileTap={{ scale: 0.9 }}
            transition={mola}
            onClick={marcar}
            aria-pressed={serie.feita}
            aria-label={
              serie.feita ? `Desmarcar série ${numero}` : `Marcar série ${numero} como feita`
            }
            className="relative grid size-12 shrink-0 place-items-center"
          >
            <motion.span
              className="grid size-9 place-items-center rounded-full border-2"
              animate={{
                backgroundColor: serie.feita ? 'var(--sucesso)' : 'rgba(0,0,0,0)',
                borderColor: serie.feita ? 'var(--sucesso)' : 'var(--input)',
              }}
              transition={{ duration: 0.2 }}
            >
              <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
                <motion.path
                  d="M5 12.5l4.5 4.5L19 7.5"
                  fill="none"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="stroke-card"
                  initial={false}
                  animate={{ pathLength: serie.feita ? 1 : 0, opacity: serie.feita ? 1 : 0 }}
                  transition={{ duration: reduzido ? 0 : 0.2 }}
                />
              </svg>
            </motion.span>
            {explosao > 0 && <Explosao key={explosao} />}
          </motion.button>
        </div>
        <AnimatePresence initial={false}>
          {aberta && (
            <motion.div
              initial={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={reduzido ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
              exit={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={reduzido ? { duration: 0.15 } : molaSuave}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 px-1 pt-1 pb-2">
                <Stepper
                  rotulo={placas ? 'Placas' : 'Carga (kg)'}
                  valor={valorCarga}
                  passo={placas ? 1 : incrementoKg}
                  min={0}
                  max={placas ? PLACAS_MAX : 500}
                  decimal={!placas}
                  aoMudar={(valor) => aoMudar(cargaDaSerie(valor, config))}
                />
                <Stepper
                  rotulo="Repetições"
                  valor={serie.reps}
                  passo={1}
                  min={0}
                  max={100}
                  aoMudar={(r) => aoMudar({ reps: r })}
                />
              </div>
              <button
                type="button"
                onClick={aoApagar}
                className="mb-1 ml-auto flex h-10 items-center gap-1.5 rounded-botao px-2 text-label text-perigo"
              >
                <Trash2 className="size-4" aria-hidden />
                Apagar série
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
