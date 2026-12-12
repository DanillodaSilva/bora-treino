import { ArrowRight } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from 'motion/react'
import { fadeReduzido, molaSuave } from '@/app/movimento'
import { dataPorExtenso, gradeDoMes, inicioMes, NOMES_DIAS, nomeDoDia } from '@/dominio/datas'
import { estadoDoDia, type EstadoDia } from '@/dominio/estatisticas'
import { criarAgenda } from '@/dominio/plano'
import { cn } from '@/lib/utils'
import type { DataISO, DiaSemana, Treino, TrocaDeDia } from '@/tipos'

interface Props {
  mes: DataISO
  direcao: number
  hoje: DataISO
  desde?: DataISO
  treinados: Set<DataISO>
  treinos: Pick<Treino, 'id' | 'letra' | 'dias' | 'ordem'>[]
  trocas?: TrocaDeDia[]
  aoSelecionar: (data: DataISO) => void
  aoMudarMes: (delta: number) => void
}

const ROTULO: Record<EstadoDia, string> = {
  treinou: 'treino feito',
  futuro: 'treino planejado',
  perdido: 'treino não feito',
  descanso: 'descanso',
}

const SEMANA: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]
const LIMIAR_PX = 64
const LIMIAR_VELOCIDADE = 500

export function CalendarioMes({
  mes,
  direcao,
  hoje,
  desde,
  treinados,
  treinos,
  trocas,
  aoSelecionar,
  aoMudarMes,
}: Props) {
  const reduzido = useReducedMotion()
  const agenda = criarAgenda(treinos, trocas)
  const atual = inicioMes(mes)

  function aoSoltar(_: unknown, info: PanInfo) {
    if (info.offset.x < -LIMIAR_PX || info.velocity.x < -LIMIAR_VELOCIDADE) aoMudarMes(1)
    else if (info.offset.x > LIMIAR_PX || info.velocity.x > LIMIAR_VELOCIDADE) aoMudarMes(-1)
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-7" aria-hidden>
        {SEMANA.map((d) => (
          <span key={d} className="py-1 text-center text-micro text-muted-foreground">
            {NOMES_DIAS[d].curto}
          </span>
        ))}
      </div>
      <div className="relative overflow-hidden">
        <AnimatePresence initial={false} mode="popLayout" custom={direcao}>
          <motion.ol
            key={atual}
            custom={direcao}
            variants={{
              entra: (d: number) => (reduzido ? { opacity: 0 } : { x: `${d * 100}%`, opacity: 0 }),
              centro: { x: 0, opacity: 1 },
              sai: (d: number) => (reduzido ? { opacity: 0 } : { x: `${d * -100}%`, opacity: 0 }),
            }}
            initial="entra"
            animate="centro"
            exit="sai"
            transition={reduzido ? fadeReduzido : molaSuave}
            drag={reduzido ? false : 'x'}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.35}
            dragSnapToOrigin
            onDragEnd={aoSoltar}
            className="grid touch-pan-y grid-cols-7 gap-y-1"
            aria-label="Dias do mês"
          >
            {gradeDoMes(atual).map((data) => {
              const doMes = inicioMes(data) === atual
              if (!doMes) return <li key={data} aria-hidden />
              const doDia = agenda(data)
              const estado = estadoDoDia(data, hoje, treinados, () => doDia.length > 0, desde)
              const ehHoje = data === hoje
              const letra = doDia[0]?.treino.letra
              const veioDe = estado === 'treinou' ? null : doDia[0]?.troca?.de
              return (
                <li key={data} className="grid place-items-center">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.92 }}
                    onClick={() => aoSelecionar(data)}
                    aria-label={`${dataPorExtenso(data)}${ehHoje ? ', hoje' : ''}: ${ROTULO[estado]}${letra && estado !== 'descanso' ? `, treino ${letra}` : ''}${veioDe ? `, veio de ${nomeDoDia(veioDe)}` : ''}`}
                    aria-current={ehHoje ? 'date' : undefined}
                    className={cn(
                      'tabular relative grid aspect-square w-full max-w-11 place-items-center rounded-full text-label transition-colors',
                      estado === 'treinou' && 'bg-dia-feito font-semibold text-primary-foreground',
                      estado === 'futuro' && 'border-[1.5px] border-dia-planejado text-foreground',
                      estado === 'perdido' &&
                        'border-[1.5px] border-dashed border-dia-perdido text-muted-foreground',
                      estado === 'descanso' && 'text-muted-foreground',
                      ehHoje && estado !== 'treinou' && 'border-primary ring-2 ring-primary/25',
                      ehHoje && 'font-bold',
                    )}
                  >
                    {Number(data.slice(8))}
                    {veioDe && (
                      <ArrowRight
                        className="absolute bottom-1 size-2.5 text-accent-text"
                        strokeWidth={3}
                        aria-hidden
                      />
                    )}
                  </motion.button>
                </li>
              )
            })}
          </motion.ol>
        </AnimatePresence>
      </div>
    </div>
  )
}
