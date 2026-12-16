import { Plus, X } from 'lucide-react'
import { useId } from 'react'
import { GradeRadio } from '@/components/shared/GradeRadio'
import { Stepper } from '@/components/shared/Stepper'
import { Button } from '@/components/ui/button'
import { novoId } from '@/db/banco'
import { useUltimoTipoCardio } from '@/db/consultas'
import {
  DISTANCIA,
  distanciaEstranha,
  fmtKm,
  MAX_CARDIOS,
  MAX_MINUTOS,
  minutosDeCardio,
  NOMES_CARDIO,
  textoDoRitmo,
  TIPOS_CARDIO,
  unidadeDoRitmo,
} from '@/dominio/cardio'
import { moedasCardio, OPCOES_CARDIO } from '@/dominio/moedas'
import type { Cardio } from '@/tipos'

const MINUTOS = OPCOES_CARDIO.map((valor) => ({ valor, rotulo: `${valor} min` }))
const TIPOS = TIPOS_CARDIO.map((valor) => ({ valor, rotulo: NOMES_CARDIO[valor] }))

interface Props {
  titulo: string
  cardios: Cardio[]
  antigo?: number | null
  semNao?: boolean
  aoMudar: (cardios: Cardio[]) => void
}

export function CamposCardio({ titulo, cardios, antigo = null, semNao = false, aoMudar }: Props) {
  const id = useId()
  const ultimo = useUltimoTipoCardio() ?? 'esteira'
  const moedas = moedasCardio(minutosDeCardio(cardios) || antigo)

  const novo = (min: number): Cardio => ({
    id: novoId(),
    tipo: cardios.at(-1)?.tipo ?? ultimo,
    minutos: min,
    distanciaKm: null,
  })
  const tirar = (i: number) => aoMudar(cardios.filter((_, j) => j !== i))
  const mudar = (i: number, parcial: Partial<Cardio>) =>
    aoMudar(cardios.map((c, j) => (j === i ? { ...c, ...parcial } : c)))

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <span id={id} className="text-label">
          {titulo}
        </span>
        <GradeRadio<number | null>
          tituloId={id}
          opcoes={semNao ? MINUTOS : [{ valor: null, rotulo: 'Não' }, ...MINUTOS]}
          valor={cardios[0]?.minutos ?? antigo}
          aoMudar={(min) => {
            if (min === null) return cardios.length ? tirar(0) : aoMudar([])
            if (cardios.length) mudar(0, { minutos: min })
            else aoMudar([novo(min)])
          }}
        />
      </div>
      {cardios.map((c, i) => (
        <CampoCardio
          key={i}
          numero={i + 1}
          cardio={c}
          aoMudar={(parcial) => mudar(i, parcial)}
          aoTirar={() => tirar(i)}
        />
      ))}
      {cardios.length > 0 && cardios.length < MAX_CARDIOS && (
        <Button
          variant="ghost"
          size="sm"
          className="self-start text-accent-text"
          onClick={() => aoMudar([...cardios, novo(OPCOES_CARDIO[0])])}
        >
          <Plus aria-hidden /> Adicionar outro
        </Button>
      )}
      <p className="tabular text-label text-muted-foreground" aria-live="polite">
        {moedas ? `Cardio vale +${moedas} moedas.` : 'Cardio de 10 min ou mais vale moedas.'}
      </p>
    </div>
  )
}

function CampoCardio({
  numero,
  cardio,
  aoMudar,
  aoTirar,
}: {
  numero: number
  cardio: Cardio
  aoMudar: (parcial: Partial<Cardio>) => void
  aoTirar: () => void
}) {
  const id = useId()
  const ritmo = textoDoRitmo(cardio)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-12 items-center justify-between">
        <span id={id} className="text-label">
          {numero > 1 ? `Cardio ${numero}` : 'Qual cardio?'}
        </span>
        {numero > 1 && (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Tirar o cardio ${numero}`}
            onClick={aoTirar}
          >
            <X aria-hidden />
          </Button>
        )}
      </div>
      <GradeRadio
        tituloId={id}
        opcoes={TIPOS}
        valor={cardio.tipo}
        aoMudar={(tipo) => aoMudar({ tipo, ...(!unidadeDoRitmo(tipo) && { distanciaKm: null }) })}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2">
        <Stepper
          rotulo="Minutos"
          valor={cardio.minutos}
          passo={5}
          min={1}
          max={MAX_MINUTOS}
          aoMudar={(min) => min !== null && aoMudar({ minutos: min })}
        />
        {unidadeDoRitmo(cardio.tipo) && (
          <Stepper
            rotulo="Distância (opcional)"
            valor={cardio.distanciaKm}
            passo={0.5}
            min={DISTANCIA.min}
            max={DISTANCIA.max}
            inicial={1}
            decimal
            aoMudar={(distanciaKm) => aoMudar({ distanciaKm })}
          />
        )}
      </div>
      {unidadeDoRitmo(cardio.tipo) && (
        <p className="tabular text-label text-muted-foreground" aria-live="polite">
          {cardio.distanciaKm ? `${fmtKm(cardio.distanciaKm)} · ${ritmo}` : 'Em quilômetros.'}
          {distanciaEstranha(cardio) && (
            <span className="block text-foreground">Confira a distância.</span>
          )}
        </p>
      )}
    </div>
  )
}
