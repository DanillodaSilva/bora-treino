import { Check } from 'lucide-react'
import { motion } from 'motion/react'
import { mola } from '@/app/movimento'
import { diaSemana, diasDaSemana, NOMES_DIAS } from '@/dominio/datas'
import { estadoDoDia, type EstadoDia } from '@/dominio/estatisticas'
import { cn } from '@/lib/utils'
import type { DataISO, Treino } from '@/tipos'

interface Props {
  inicio: DataISO
  hoje: DataISO
  desde?: DataISO
  treinados: Set<DataISO>
  treinos: Pick<Treino, 'letra' | 'dias' | 'ordem'>[]
  aoSelecionar?: (data: DataISO) => void
}

const ROTULO: Record<EstadoDia, string> = {
  treinou: 'treino feito',
  futuro: 'treino planejado',
  perdido: 'treino não feito',
  descanso: 'descanso',
}

export function FaixaSemana({ inicio, hoje, desde, treinados, treinos, aoSelecionar }: Props) {
  const planejados = new Set(treinos.flatMap((t) => t.dias))
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Semana de treino">
      {diasDaSemana(inicio).map((data) => {
        const dia = diaSemana(data)
        const letra = [...treinos]
          .sort((a, b) => a.ordem - b.ordem)
          .find((t) => t.dias.includes(dia))?.letra
        const estado = estadoDoDia(data, hoje, treinados, planejados, desde)
        const ehHoje = data === hoje
        return (
          <li key={data}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={mola}
              onClick={() => aoSelecionar?.(data)}
              className="flex min-h-16 w-full flex-col items-center gap-1.5 rounded-botao py-1.5"
              aria-label={`${NOMES_DIAS[dia].longo}${ehHoje ? ', hoje' : ''}: ${ROTULO[estado]}${letra ? `, treino ${letra}` : ''}`}
              aria-current={ehHoje ? 'date' : undefined}
            >
              <span
                className={cn('text-micro', ehHoje ? 'text-accent-text' : 'text-muted-foreground')}
              >
                {NOMES_DIAS[dia].curto}
              </span>
              <span
                className={cn(
                  'tabular grid size-9 place-items-center rounded-full text-label',
                  estado === 'treinou' && 'bg-dia-feito text-primary-foreground',
                  estado === 'futuro' && 'border-2 border-dia-planejado text-foreground',
                  estado === 'perdido' &&
                    'border-2 border-dashed border-dia-perdido text-muted-foreground',
                  estado === 'descanso' && 'text-dia-descanso',
                  ehHoje && estado !== 'treinou' && 'border-primary ring-2 ring-primary/25',
                )}
              >
                {estado === 'treinou' ? (
                  <Check className="size-4" strokeWidth={3} aria-hidden />
                ) : estado === 'descanso' ? (
                  <span className="h-0.5 w-3 rounded-full bg-current" aria-hidden />
                ) : (
                  letra
                )}
              </span>
            </motion.button>
          </li>
        )
      })}
    </ol>
  )
}
