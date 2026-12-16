import { diaMes } from '@/dominio/datas'
import { NOME_DA_POSE } from '@/dominio/fotos'
import { cn } from '@/lib/utils'
import type { Foto, Id } from '@/tipos'
import { descricaoDaFoto, ImagemDaFoto } from './ImagemDaFoto'

interface Props {
  fotos: Foto[]
  aoTocar: (foto: Foto) => void
  marcada?: Id | null
  legenda?: (foto: Foto) => string
}

const diaEPose = (f: Foto) => `${diaMes(f.data)} · ${NOME_DA_POSE[f.pose]}`

export function GradeDeFotos({ fotos, aoTocar, marcada, legenda = diaEPose }: Props) {
  return (
    <ul className="grid grid-cols-3 gap-2">
      {fotos.map((f) => {
        const atual = f.id === marcada
        return (
          <li key={f.id}>
            <button
              type="button"
              aria-label={descricaoDaFoto(f)}
              aria-pressed={marcada === undefined ? undefined : atual}
              onClick={() => aoTocar(f)}
              className="block w-full rounded-campo text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ImagemDaFoto
                foto={f}
                mini
                decorativa
                className={cn(
                  'aspect-[3/4] w-full rounded-campo object-cover',
                  atual && 'outline-3 outline-offset-1 outline-primary',
                )}
              />
              <span
                className={cn(
                  'tabular mt-1 block truncate text-label',
                  atual ? 'font-semibold' : 'text-muted-foreground',
                )}
              >
                {legenda(f)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
