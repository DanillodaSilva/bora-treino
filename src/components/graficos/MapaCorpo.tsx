import type { KeyboardEvent } from 'react'
import { fmtSeries } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { corDoMapa, type CorMapa, type GrupoMusculo } from '@/dominio/musculos'
import { cn } from '@/lib/utils'
import type { Grupo, MetaSeries } from '@/tipos'
import { COSTAS, ESPELHO, FRENTE, SILHUETA, TOQUE, type Regiao } from './desenhoCorpo'

export const COR_MAPA: Record<CorMapa, { cor: string; rotulo: string }> = {
  nada: { cor: 'var(--mapa-nada)', rotulo: 'nada' },
  pouco: { cor: 'var(--mapa-pouco)', rotulo: 'pouco' },
  na_meta: { cor: 'var(--mapa-meta)', rotulo: 'na meta' },
  acima: { cor: 'var(--mapa-acima)', rotulo: 'acima' },
}

const CASCATA_MS = 20

interface Props {
  series: Record<Grupo, number>
  meta: MetaSeries
  porSemana?: boolean
  aoTocar?: (grupo: GrupoMusculo) => void
  legenda?: boolean
  className?: string
}

export function MapaCorpo({
  series,
  meta,
  porSemana = false,
  aoTocar,
  legenda = true,
  className,
}: Props) {
  return (
    <Corpo
      pintar={(grupo) => ({
        cor: COR_MAPA[corDoMapa(series[grupo], meta)].cor,
        texto: fmtSeries(series[grupo], porSemana),
      })}
      legenda={legenda ? Object.values(COR_MAPA) : undefined}
      aoTocar={aoTocar}
      className={className}
    />
  )
}

interface PropsCorpo {
  pintar: (grupo: GrupoMusculo) => { cor: string; texto: string }
  legenda?: { cor: string; rotulo: string }[]
  aoTocar?: (grupo: GrupoMusculo) => void
  className?: string
}

export function Corpo({ pintar, legenda, aoTocar, className }: PropsCorpo) {
  const comum = { pintar, aoTocar }
  return (
    <figure className={cn('flex flex-col gap-3', className)}>
      <div className="grid grid-cols-2 gap-2">
        <Boneco {...comum} nome="Frente" regioes={FRENTE} rosto />
        <Boneco {...comum} nome="Costas" regioes={COSTAS} />
      </div>
      {legenda && (
        <ul
          className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-label text-muted-foreground"
          aria-label="Legenda"
        >
          {legenda.map(({ cor, rotulo }) => (
            <li key={rotulo} className="flex items-center gap-1.5">
              <span
                className="size-3 rounded-[4px] border border-[var(--mapa-contorno)]"
                style={{ background: cor }}
                aria-hidden
              />
              {rotulo}
            </li>
          ))}
        </ul>
      )}
    </figure>
  )
}

function Silhueta() {
  return (
    <>
      <circle cx="47.5" cy="9.5" r="4.6" />
      <circle cx="72.5" cy="9.5" r="4.6" />
      <rect x="44" y="5.5" width="32" height="31" rx="14" />
      <rect x="52" y="30" width="16" height="18" rx="5" />
      <path d={SILHUETA.tronco} />
      <Par d={SILHUETA.braco} />
      <Par d={SILHUETA.perna} />
    </>
  )
}

function Par({ d }: { d: string }) {
  return (
    <>
      <path d={d} />
      <path d={d} transform={ESPELHO} />
    </>
  )
}

function Boneco({
  nome,
  regioes,
  rosto = false,
  pintar,
  aoTocar,
}: Pick<PropsCorpo, 'pintar' | 'aoTocar'> & {
  nome: string
  regioes: Regiao[]
  rosto?: boolean
}) {
  function tecla(e: KeyboardEvent, grupo: GrupoMusculo) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    aoTocar?.(grupo)
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-1">
      <svg
        viewBox="0 0 120 246"
        role="group"
        aria-label={nome}
        className="h-auto w-full max-w-44 touch-manipulation"
      >
        <g fill="var(--mapa-contorno)" stroke="var(--mapa-contorno)" strokeWidth="2.4">
          <Silhueta />
        </g>
        <g fill="var(--mapa-corpo)">
          <Silhueta />
        </g>
        {rosto && (
          <g fill="var(--mapa-contorno)">
            <circle cx="52.6" cy="18.5" r="1.7" />
            <circle cx="67.4" cy="18.5" r="1.7" />
            <rect x="54.5" y="23.4" width="11" height="6.6" rx="3.3" opacity="0.5" />
          </g>
        )}
        {aoTocar && (
          <g fill="transparent" className="cursor-pointer">
            {regioes.map(({ grupo }) => (
              <g key={grupo} onClick={() => aoTocar(grupo)}>
                <Par d={TOQUE[grupo]} />
              </g>
            ))}
          </g>
        )}
        {regioes.map(({ grupo, caminhos }, i) => (
          <g
            key={grupo}
            role={aoTocar ? 'button' : 'img'}
            tabIndex={aoTocar ? 0 : undefined}
            aria-label={`${NOMES_GRUPO[grupo]}: ${pintar(grupo).texto}`}
            onClick={aoTocar && (() => aoTocar(grupo))}
            onKeyDown={aoTocar && ((e) => tecla(e, grupo))}
            fill={pintar(grupo).cor}
            className={cn(
              'animate-in duration-200 fill-mode-backwards fade-in outline-none motion-reduce:animate-none',
              'transition-[fill] focus-visible:stroke-ring focus-visible:stroke-2 motion-reduce:transition-none',
              aoTocar && 'cursor-pointer',
            )}
            style={{ animationDelay: `${i * CASCATA_MS}ms`, transitionDuration: '250ms' }}
          >
            {caminhos.map((d) => (
              <Par key={d} d={d} />
            ))}
          </g>
        ))}
      </svg>
      <span className="text-label text-muted-foreground" aria-hidden>
        {nome}
      </span>
    </div>
  )
}
