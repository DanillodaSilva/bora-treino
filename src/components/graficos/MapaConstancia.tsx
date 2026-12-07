import { dataPorExtenso, NOMES_DIAS } from '@/dominio/datas'
import type { EstadoDia } from '@/dominio/estatisticas'
import { cn } from '@/lib/utils'
import type { DataISO, DiaSemana } from '@/tipos'

const CLASSE: Record<EstadoDia, string> = {
  treinou: 'bg-dia-feito',
  perdido: 'border border-dashed border-dia-planejado',
  descanso: 'bg-card-2',
  futuro: 'border border-border',
}

const ROTULO: Record<EstadoDia, string> = {
  treinou: 'Treinou',
  perdido: 'Não feito',
  descanso: 'Descanso',
  futuro: 'Ainda não chegou',
}

const LINHAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

export function MapaConstancia({ dias }: { dias: { data: DataISO; estado: EstadoDia }[] }) {
  const semanas = Array.from({ length: Math.ceil(dias.length / 7) }, (_, i) =>
    dias.slice(i * 7, i * 7 + 7),
  )
  const treinados = dias.filter((d) => d.estado === 'treinou').length
  return (
    <figure
      className="flex flex-col gap-2"
      aria-label={`Mapa de constância: ${treinados} dias treinados em ${semanas.length} semanas`}
    >
      <div className="flex gap-1.5">
        <div className="grid grid-rows-7 gap-[3px]" aria-hidden>
          {LINHAS.map((d) => (
            <span
              key={d}
              className="flex h-4 items-center text-[10px] leading-none text-muted-foreground"
            >
              {d % 2 === 1 ? NOMES_DIAS[d].curto.charAt(0) : ''}
            </span>
          ))}
        </div>
        <div
          className="grid flex-1 grid-flow-col grid-rows-7 gap-[3px]"
          style={{ gridTemplateColumns: `repeat(${semanas.length}, minmax(0, 1fr))` }}
        >
          {dias.map((d) => (
            <span
              key={d.data}
              title={`${dataPorExtenso(d.data)}: ${ROTULO[d.estado]}`}
              className={cn('h-4 rounded-[4px]', CLASSE[d.estado])}
            />
          ))}
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-3 gap-y-1 px-1" aria-label="Legenda">
        {(['treinou', 'perdido', 'descanso'] as const).map((e) => (
          <li key={e} className="flex items-center gap-1.5 text-micro text-muted-foreground">
            <span className={cn('size-3 rounded-[3px]', CLASSE[e])} aria-hidden />
            {ROTULO[e]}
          </li>
        ))}
      </ul>
    </figure>
  )
}
