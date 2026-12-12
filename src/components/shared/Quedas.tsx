import { Plus, X } from 'lucide-react'
import { AJUSTE_MAX } from '@/dominio/corpoNaSerie'
import { MAX_QUEDAS, novaQueda, quedaCom, unidadeDaSerie, valorDaQueda } from '@/dominio/quedas'
import { textoDaQueda } from '@/dominio/textoSerie'
import { PLACAS_MAX } from '@/dominio/unidades'
import type { ConfigUnidade, Queda, Serie } from '@/tipos'
import { Stepper } from './Stepper'

interface Props {
  serie: Serie
  config: ConfigUnidade
  passoKg: number
  daUltimaVez?: Queda[]
  aoMudar: (quedas: Queda[]) => void
}

export function Quedas({ serie, config, passoKg, daUltimaVez, aoMudar }: Props) {
  const quedas = serie.quedas ?? []
  const unidade = unidadeDaSerie(serie, config)
  const corpo = unidade === 'corpo'
  const placas = unidade === 'placa'
  const proxima = daUltimaVez?.[quedas.length]

  const trocar = (i: number, nova: Queda) => aoMudar(quedas.map((q, n) => (n === i ? nova : q)))

  return (
    <>
      {quedas.map((q, i) => {
        const valor = valorDaQueda(q, unidade)
        return (
          <div key={i} role="group" aria-label={`Queda ${i + 1}`} className="px-1 pb-2">
            <div className="flex items-center justify-between">
              <span className="text-label font-semibold">Queda {i + 1}</span>
              <button
                type="button"
                onClick={() => aoMudar(quedas.filter((_, n) => n !== i))}
                aria-label={`Tirar queda ${i + 1}`}
                className="-mr-1 grid size-12 place-items-center rounded-botao text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] gap-2">
              <Stepper
                rotulo={corpo ? 'Lastro ou ajuda (kg)' : placas ? 'Placas' : 'Carga (kg)'}
                valor={valor}
                passo={placas ? 1 : passoKg}
                min={corpo ? -AJUSTE_MAX : 0}
                max={corpo ? AJUSTE_MAX : placas ? PLACAS_MAX : 500}
                decimal={!placas}
                aoMudar={(v) => trocar(i, quedaCom(serie, config, v, q.reps))}
              />
              <Stepper
                rotulo="Repetições"
                valor={q.reps}
                passo={1}
                min={0}
                max={100}
                aoMudar={(reps) => trocar(i, { ...q, reps })}
              />
            </div>
          </div>
        )
      })}
      {quedas.length < MAX_QUEDAS && (
        <button
          type="button"
          onClick={() => aoMudar([...quedas, novaQueda(serie, config, passoKg, proxima)])}
          className="tabular flex min-h-12 items-center gap-1.5 rounded-botao px-2 text-left text-label text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Plus className="size-4 shrink-0" aria-hidden />
          Queda{proxima && ` (última vez: ${textoDaQueda(proxima, unidade)})`}
        </button>
      )}
    </>
  )
}
