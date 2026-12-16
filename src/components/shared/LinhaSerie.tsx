import { Play, Smartphone, Sparkles, Target, Trash2 } from 'lucide-react'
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
import { CronometroSerie } from '@/components/sessao/CronometroSerie'
import { atualizarSerie, marcarSerie } from '@/db/repositorios'
import { AJUSTE_MAX, comAjuste } from '@/dominio/corpoNaSerie'
import {
  formatoDaSerie,
  PASSO_SEGUNDOS,
  SEGUNDOS_MAX,
  SEGUNDOS_MIN,
  SEGUNDOS_PADRAO,
} from '@/dominio/formatoSerie'
import { unidadeDaSerie } from '@/dominio/quedas'
import { falaDaSerie, falaDoTempo, partesDaSerie } from '@/dominio/textoSerie'
import { CARGA_MAX, cargaDaSerie, KG, PLACAS_MAX, valorNaUnidade } from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import { vibrar } from '@/nativo/vibrar'
import { useCronometroSerie } from '@/store/cronometroSerie'
import type { ConfigUnidade, Queda, Serie } from '@/tipos'
import { Explosao } from './Explosao'
import { Quedas } from './Quedas'
import { Stepper } from './Stepper'

const LARGURA_APAGAR = 112

interface Props {
  serie: Serie
  numero: number
  nome?: string
  incrementoKg: number
  config?: ConfigUnidade
  aberta: boolean
  recorde?: boolean
  bateuMeta?: boolean
  peloVolume?: boolean
  explosao?: number
  alvoSeg?: number
  quedasDaUltimaVez?: Queda[]
  aoAlternar: () => void
  aoMudar: (parcial: Partial<Omit<Serie, 'id'>>) => void
  aoMarcar?: (feita: boolean) => void
  aoMarcada?: (feita: boolean, segundos?: number) => void
  aoIniciarTempo?: () => void
  aoApagar: () => void
}

export function LinhaSerie({
  serie,
  numero,
  nome,
  incrementoKg,
  config = KG,
  aberta,
  recorde = false,
  bateuMeta = false,
  peloVolume = false,
  explosao = 0,
  alvoSeg,
  quedasDaUltimaVez,
  aoAlternar,
  aoMudar,
  aoMarcar,
  aoMarcada,
  aoIniciarTempo,
  aoApagar,
}: Props) {
  const reduzido = useReducedMotion()
  const controles = useDragControls()
  const x = useMotionValue(0)
  const opacidadeApagar = useTransform(x, [-24, -1], [1, 0])
  const caixa = useRef<HTMLDivElement>(null)
  const marcarRef = useRef<HTMLButtonElement>(null)
  const [revelada, setRevelada] = useState(false)
  const [gravado, setGravado] = useState<number | null>(null)
  const rodando = useCronometroSerie((s) => s.serieId === serie.id)
  const encerrarCronometro = useCronometroSerie((s) => s.encerrar)

  async function marcar() {
    const feita = !serie.feita
    if (aoMarcar) aoMarcar(feita)
    else await marcarSerie(serie.id, feita)
    if (feita) vibrar.serie()
    aoMarcada?.(feita)
  }

  async function parar(segundos: number) {
    encerrarCronometro()
    await atualizarSerie(serie.id, { segundos })
    await marcarSerie(serie.id, true)
    vibrar.serie()
    setGravado(segundos)
    marcarRef.current?.focus({ preventScroll: true })
    aoMarcada?.(true, segundos)
  }

  function cancelar() {
    encerrarCronometro()
    marcarRef.current?.focus({ preventScroll: true })
  }

  function fechar() {
    setRevelada(false)
    animate(x, 0, mola)
  }

  const unidade = unidadeDaSerie(serie, config)
  const placas = unidade === 'placa'
  const corpo = unidade === 'corpo'
  const tempo = formatoDaSerie(serie) === 'tempo'
  const valorCarga = valorNaUnidade(serie, unidade)
  const { carga, quantidade, quedas } = partesDaSerie(serie, config)
  const rotulo = nome ? `série ${numero} de ${nome}` : `série ${numero}`
  const alvo = alvoSeg ?? serie.segundos ?? SEGUNDOS_PADRAO

  function mudarCarga(valor: number | null) {
    if (corpo) return aoMudar(comAjuste(serie, serie.corpoKg ?? null, valor))
    aoMudar(cargaDaSerie(valor, { ...config, unidade }))
  }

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
        {nome && <p className="truncate px-2 pt-2 text-label text-muted-foreground">{nome}</p>}
        <div
          className="flex min-h-14 touch-pan-y items-center gap-2 pl-1"
          onPointerDown={(e) => controles.start(e)}
        >
          {!nome && (
            <span
              className={cn(
                'tabular grid size-7 shrink-0 place-items-center rounded-full text-label',
                serie.feita ? 'text-sucesso' : 'text-muted-foreground',
              )}
            >
              {numero}
            </span>
          )}
          <button
            type="button"
            onClick={revelada ? fechar : aoAlternar}
            aria-expanded={aberta}
            aria-label={`S${rotulo.slice(1)}: ${falaDaSerie(serie, config)}. ${aberta ? 'Fechar ajuste' : 'Ajustar'}`}
            className="flex min-h-12 min-w-0 flex-1 flex-wrap content-center items-center gap-x-2 rounded-botao px-1 py-1 text-left"
          >
            <span className="tabular text-heading">{carga}</span>
            {quantidade !== null && (
              <span className="tabular shrink-0 text-body text-muted-foreground">
                × {quantidade}
              </span>
            )}
            {quedas.map((q, i) => (
              <span key={i} className="tabular shrink-0 text-label text-muted-foreground">
                → {q}
              </span>
            ))}
          </button>
          <AnimatePresence>
            {(recorde || bateuMeta) && (
              <motion.span
                className="relative inline-flex shrink-0 items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--capi-ouro)_22%,var(--card))] px-2 py-1 text-micro text-recorde"
                initial={reduzido ? { opacity: 0 } : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={reduzido ? { duration: 0.15 } : mola}
              >
                {bateuMeta ? (
                  <Target className="size-3.5" aria-hidden />
                ) : (
                  <Sparkles className="size-3.5" aria-hidden />
                )}
                {bateuMeta ? 'Meta!' : 'Recorde!'}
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
                pelo popup
              </motion.span>
            )}
          </AnimatePresence>
          {tempo && (
            <span role="status" className="sr-only">
              {gravado !== null && serie.feita && `Série gravada: ${falaDoTempo(gravado)}`}
            </span>
          )}
          {tempo && !serie.feita && aoIniciarTempo && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              transition={mola}
              onClick={aoIniciarTempo}
              disabled={rodando}
              aria-label={`Cronometrar ${rotulo}, alvo de ${falaDoTempo(alvo)}`}
              className="grid size-12 shrink-0 place-items-center rounded-full bg-primary/14 text-accent-text transition-opacity disabled:opacity-40"
            >
              <Play className="size-5 translate-x-px fill-current" aria-hidden />
            </motion.button>
          )}
          <motion.button
            ref={marcarRef}
            type="button"
            whileTap={{ scale: 0.9 }}
            transition={mola}
            onClick={() => {
              if (rodando) encerrarCronometro()
              void marcar()
            }}
            aria-pressed={serie.feita}
            aria-label={serie.feita ? `Desmarcar ${rotulo}` : `Marcar ${rotulo} como feita`}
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
          {rodando && (
            <motion.div
              key="cronometro"
              initial={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={reduzido ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
              transition={reduzido ? { duration: 0.15 } : molaSuave}
              className="overflow-hidden"
            >
              <CronometroSerie
                alvoSeg={alvo}
                aoParar={(s) => void parar(s)}
                aoCancelar={cancelar}
              />
            </motion.div>
          )}
          {aberta && !rodando && (
            <motion.div
              key="ajuste"
              initial={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
              animate={reduzido ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
              exit={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={reduzido ? { duration: 0.15 } : molaSuave}
              className="overflow-hidden"
            >
              <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2 px-1 pt-1 pb-2">
                <Stepper
                  rotulo={corpo ? 'Lastro ou ajuda (kg)' : placas ? 'Placas' : 'Carga (kg)'}
                  valor={valorCarga}
                  passo={placas ? 1 : incrementoKg}
                  min={corpo ? -AJUSTE_MAX : 0}
                  max={corpo ? AJUSTE_MAX : placas ? PLACAS_MAX : CARGA_MAX}
                  decimal={!placas}
                  aoMudar={mudarCarga}
                />
                {tempo ? (
                  <Stepper
                    rotulo="Segundos"
                    valor={serie.segundos ?? null}
                    passo={PASSO_SEGUNDOS}
                    min={SEGUNDOS_MIN}
                    max={SEGUNDOS_MAX}
                    aoMudar={(s) => s !== null && aoMudar({ segundos: s })}
                  />
                ) : (
                  <Stepper
                    rotulo="Repetições"
                    valor={serie.reps}
                    passo={1}
                    min={0}
                    max={100}
                    aoMudar={(r) => aoMudar({ reps: r })}
                  />
                )}
              </div>
              {corpo && (
                <p className="px-1 pb-1 text-label text-muted-foreground">
                  Negativo é ajuda do elástico ou da máquina.
                </p>
              )}
              {!tempo && (
                <Quedas
                  serie={serie}
                  config={config}
                  passoKg={incrementoKg}
                  daUltimaVez={quedasDaUltimaVez}
                  aoMudar={(lista) => aoMudar({ quedas: lista.length ? lista : undefined })}
                />
              )}
              <button
                type="button"
                onClick={aoApagar}
                className="mb-1 ml-auto flex min-h-12 items-center gap-1.5 rounded-botao px-2 text-label text-perigo"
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
