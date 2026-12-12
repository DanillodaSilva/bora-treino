import { useId, useState } from 'react'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import type { TreinoCurto } from '@/db/repositorios'
import { encurtarTreino, jaCabe, OPCOES_PRESSA } from '@/dominio/pressa'
import { cn } from '@/lib/utils'
import type { ExercicioPlano, Grupo, MetaSeries, MinutosPressa } from '@/tipos'

interface Props {
  aberta: boolean
  exercicios: ExercicioPlano[]
  seriesDaSemana: Partial<Record<Grupo, number>>
  meta: MetaSeries
  aoFechar: () => void
  aoComecar: (curto: TreinoCurto) => Promise<void>
}

const MINUTOS_PADRAO: MinutosPressa = 30

export function FolhaPressa(props: Props) {
  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Quanto tempo você tem?">
      {props.aberta && <Formulario {...props} />}
    </Folha>
  )
}

function Formulario({ exercicios, seriesDaSemana, meta, aoComecar }: Props) {
  const grupo = useId()
  const [minutos, setMinutos] = useState<MinutosPressa>(
    jaCabe(exercicios, MINUTOS_PADRAO) ? OPCOES_PRESSA[0] : MINUTOS_PADRAO,
  )
  const [enviando, setEnviando] = useState(false)
  const curto = encurtarTreino(exercicios, minutos, seriesDaSemana, meta)
  const cerca = Math.round(curto.segundos / 60)

  return (
    <form
      className="flex flex-col gap-4 pb-2"
      onSubmit={(e) => {
        e.preventDefault()
        setEnviando(true)
        const series = Object.fromEntries(exercicios.map((x, i) => [x.id, curto.series[i]]))
        void aoComecar({ minutos, series }).finally(() => setEnviando(false))
      }}
    >
      <div role="radiogroup" aria-label="Tempo" className="grid grid-cols-3 gap-2">
        {OPCOES_PRESSA.map((m) => {
          const cabe = jaCabe(exercicios, m)
          return (
            <label
              key={m}
              className={cn(
                'tabular flex min-h-14 flex-col items-center justify-center rounded-campo border px-1 text-label transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring',
                minutos === m
                  ? 'border-primary bg-primary/14 font-semibold text-foreground'
                  : 'border-input text-muted-foreground',
                cabe && 'border-dashed',
              )}
            >
              <input
                type="radio"
                name={grupo}
                className="sr-only"
                checked={minutos === m}
                disabled={cabe}
                onChange={() => setMinutos(m)}
              />
              {m} min {cabe && <span className="text-micro">já cabe</span>}
            </label>
          )
        })}
      </div>
      <ul className="flex flex-col divide-y divide-border rounded-campo bg-card-2 px-3">
        {exercicios.map((e, i) => (
          <Linha key={e.id} nome={e.nome} antes={e.series} depois={curto.series[i]} />
        ))}
      </ul>
      <p className="tabular text-label text-muted-foreground" aria-live="polite">
        {curto.cabe
          ? `Cerca de ${cerca} min. A sua ficha não muda.`
          : `O mais curto que dá é cerca de ${cerca} min. A sua ficha não muda.`}
      </p>
      <Button type="submit" size="lg" disabled={enviando}>
        Começar treino curto
      </Button>
    </form>
  )
}

function Linha({ nome, antes, depois }: { nome: string; antes: number; depois: number }) {
  const series = depois === 1 ? 'série' : 'séries'
  const fora = depois === 0
  const mudou = depois !== antes
  return (
    <li className="flex min-h-12 items-center justify-between gap-3 py-2">
      <span className={cn('min-w-0 text-body', fora && 'text-muted-foreground')}>{nome}</span>
      <span
        className={cn(
          'tabular shrink-0 text-label',
          mudou && !fora ? 'font-semibold text-accent-text' : 'text-muted-foreground',
        )}
      >
        {fora ? (
          'fica de fora'
        ) : mudou ? (
          <>
            <span className="sr-only">
              de {antes} para {depois} {series}
            </span>
            <span aria-hidden>
              {antes} → {depois} {series}
            </span>
          </>
        ) : (
          `${depois} ${series}`
        )}
      </span>
    </li>
  )
}
