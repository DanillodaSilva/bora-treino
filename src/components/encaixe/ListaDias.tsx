import { ChevronRight } from 'lucide-react'
import { diaSemana, NOMES_DIAS } from '@/dominio/datas'
import type { DiaCandidato } from '@/dominio/encaixe'
import { NOMES_GRUPO } from '@/dominio/grupos'
import type { DataISO } from '@/tipos'

interface Props {
  dias: DiaCandidato[]
  hoje: DataISO
  aoEscolher: (data: DataISO) => void
}

export function ListaDias({ dias, hoje, aoEscolher }: Props) {
  if (!dias.length)
    return (
      <p className="rounded-campo bg-card-2 p-3 text-body">Não sobrou dia livre nesta semana.</p>
    )
  return (
    <ul className="flex flex-col gap-2" aria-label="Dias livres">
      {dias.map(({ data, conflito }) => (
        <li key={data}>
          <button
            type="button"
            onClick={() => aoEscolher(data)}
            className="flex min-h-14 w-full items-center gap-3 rounded-campo bg-card-2 px-3 py-2 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-body font-semibold">
                {data === hoje ? 'Hoje' : NOMES_DIAS[diaSemana(data)].longo}
              </span>
              {conflito && (
                <span className="block text-label text-muted-foreground">
                  perto de outro treino de {NOMES_GRUPO[conflito].toLowerCase()}
                </span>
              )}
            </span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  )
}
