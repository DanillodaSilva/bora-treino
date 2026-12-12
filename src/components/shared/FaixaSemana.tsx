import { ArrowRight, Check } from 'lucide-react'
import { motion } from 'motion/react'
import { mola } from '@/app/movimento'
import { diaSemana, diasDaSemana, NOMES_DIAS, nomeDoDia } from '@/dominio/datas'
import { estadoDoDia, type EstadoDia } from '@/dominio/estatisticas'
import { criarAgenda } from '@/dominio/plano'
import { cn } from '@/lib/utils'
import type { DataISO, Treino, TrocaDeDia } from '@/tipos'

interface Props {
  inicio: DataISO
  hoje: DataISO
  desde?: DataISO
  treinados: Set<DataISO>
  treinos: Pick<Treino, 'id' | 'letra' | 'dias' | 'ordem'>[]
  trocas?: TrocaDeDia[]
  aoSelecionar?: (data: DataISO) => void
}

const ROTULO: Record<EstadoDia, string> = {
  treinou: 'treino feito',
  futuro: 'treino planejado',
  perdido: 'treino não feito',
  descanso: 'descanso',
}

export function FaixaSemana({
  inicio,
  hoje,
  desde,
  treinados,
  treinos,
  trocas,
  aoSelecionar,
}: Props) {
  const agenda = criarAgenda(treinos, trocas)
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Semana de treino">
      {diasDaSemana(inicio).map((data) => {
        const dia = diaSemana(data)
        const doDia = agenda(data)
        const letra = doDia[0]?.treino.letra
        const veioDe = doDia[0]?.troca?.de
        const estado = estadoDoDia(data, hoje, treinados, () => doDia.length > 0, desde)
        const ehHoje = data === hoje
        return (
          <li key={data}>
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={mola}
              onClick={() => aoSelecionar?.(data)}
              className="flex min-h-16 w-full flex-col items-center gap-1.5 rounded-botao py-1.5"
              aria-label={`${NOMES_DIAS[dia].longo}${ehHoje ? ', hoje' : ''}: ${ROTULO[estado]}${letra ? `, treino ${letra}` : ''}${veioDe ? `, veio de ${nomeDoDia(veioDe)}` : ''}`}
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
                  <span className="flex items-center">
                    {veioDe && (
                      <ArrowRight
                        className="size-2.5 text-accent-text"
                        strokeWidth={3}
                        aria-hidden
                      />
                    )}
                    {letra}
                  </span>
                )}
              </span>
            </motion.button>
          </li>
        )
      })}
    </ol>
  )
}
