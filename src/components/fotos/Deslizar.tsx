import { ChevronsLeftRight } from 'lucide-react'
import { useState } from 'react'
import { dataCompleta } from '@/dominio/datas'
import { cn } from '@/lib/utils'
import type { Foto } from '@/tipos'
import { ImagemDaFoto } from './ImagemDaFoto'

const ETIQUETA =
  'tabular pointer-events-none absolute top-2 rounded-full bg-black/70 px-2.5 py-1 text-label text-white'

export function Deslizar({ antes, depois }: { antes: Foto; depois: Foto }) {
  const [parte, setParte] = useState(50)
  const proporcao = Math.min(antes.largura / antes.altura, depois.largura / depois.altura)
  return (
    <div
      className="relative w-full touch-pan-y overflow-hidden rounded-card bg-black select-none"
      style={{ aspectRatio: proporcao }}
    >
      <input
        type="range"
        min={0}
        max={100}
        value={parte}
        aria-label="Dividir as duas fotos"
        aria-valuetext={`${parte}% da foto de ${dataCompleta(antes.data)}`}
        onChange={(e) => setParte(Number(e.target.value))}
        className="peer absolute inset-0 z-10 m-0 size-full cursor-ew-resize touch-pan-y opacity-0"
      />
      <ImagemDaFoto foto={depois} className="absolute inset-0 size-full object-contain" />
      <div
        className="absolute inset-0 bg-black"
        style={{ clipPath: `inset(0 ${100 - parte}% 0 0)` }}
      >
        <ImagemDaFoto foto={antes} className="size-full object-contain" />
      </div>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-white"
        style={{ left: `${parte}%` }}
      >
        <span className="absolute top-1/2 left-1/2 grid size-11 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-black shadow-md">
          <ChevronsLeftRight className="size-5" />
        </span>
      </span>
      <span className={cn(ETIQUETA, 'left-2')}>{dataCompleta(antes.data)}</span>
      <span className={cn(ETIQUETA, 'right-2')}>{dataCompleta(depois.data)}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 rounded-card ring-ring ring-inset peer-focus-visible:ring-4"
      />
    </div>
  )
}
