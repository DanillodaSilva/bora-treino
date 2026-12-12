import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { FolhaMeta } from '@/components/musculos/FolhaMeta'
import type { AlvoMusculo } from '@/components/musculos/FolhaMusculo'
import { Button } from '@/components/ui/button'
import { diaMes, inicioSemana, somarDias } from '@/dominio/datas'
import { fmtSeries } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import {
  linhasDaSemana,
  metaDeSeries,
  seriesOutros,
  seriesPorGrupo,
  situacaoNaMeta,
  type SerieMusculo,
  type SessaoMusculo,
  type Situacao,
} from '@/dominio/musculos'
import { cn } from '@/lib/utils'
import type { DataISO, Grupo, MetaSeries, Perfil } from '@/tipos'

const SELO: Record<Situacao, { texto: string; classe: string }> = {
  abaixo: { texto: 'Abaixo', classe: 'bg-card-2 text-muted-foreground' },
  na_meta: { texto: 'Na meta', classe: 'bg-sucesso/12 text-sucesso' },
  acima: { texto: 'Acima', classe: 'bg-primary/12 text-accent-text' },
}

interface Props {
  perfil: Pick<Perfil, 'metaSeries' | 'experiencia'>
  series: SerieMusculo[]
  sessoes: SessaoMusculo[]
  gruposDaFicha: Grupo[]
  hoje: DataISO
  aoTocar: (alvo: AlvoMusculo) => void
}

export function SeriesPorMusculo({ perfil, series, sessoes, gruposDaFicha, hoje, aoTocar }: Props) {
  const atual = inicioSemana(hoje)
  const [semana, setSemana] = useState(atual)
  const [alterando, setAlterando] = useState(false)
  const meta = metaDeSeries(perfil)
  const fim = somarDias(semana, 6)

  const { linhas, outros, primeira, escala } = useMemo(() => {
    const total = seriesPorGrupo(series, sessoes, semana, fim)
    const linhas = linhasDaSemana(total, gruposDaFicha)
    const primeira = sessoes
      .filter((s) => s.status === 'concluida')
      .reduce((menor, s) => (s.data < menor ? s.data : menor), hoje)
    return {
      linhas,
      outros: seriesOutros(series, sessoes, semana, fim),
      primeira: inicioSemana(primeira),
      escala: Math.max(meta.max * 1.25, ...linhas.map((l) => l.series)),
    }
  }, [series, sessoes, gruposDaFicha, semana, fim, hoje, meta.max])

  const quando = semana === atual ? 'esta semana' : `na semana de ${diaMes(semana)}`

  return (
    <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-series">
      <h2 id="titulo-series" className="px-1 text-heading">
        Séries por semana
      </h2>
      <div className="flex items-center justify-between rounded-botao bg-card-2">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Semana anterior"
          disabled={semana <= primeira}
          onClick={() => setSemana(somarDias(semana, -7))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <span className="tabular text-label" aria-live="polite">
          Semana de {diaMes(semana)}
        </span>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Próxima semana"
          disabled={semana >= atual}
          onClick={() => setSemana(somarDias(semana, 7))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>

      {linhas.length || outros ? (
        <ul className="flex flex-col">
          {linhas.map((l) => (
            <Linha
              key={l.grupo}
              nome={NOMES_GRUPO[l.grupo]}
              series={l.series}
              meta={meta}
              escala={escala}
              aoTocar={() =>
                aoTocar({ grupo: l.grupo, total: l.series, inicio: semana, fim, quando })
              }
            />
          ))}
          {outros > 0 && (
            <li className="flex min-h-12 items-center gap-2 px-1">
              <span className="w-20 shrink-0 text-label">Outros</span>
              <Barra series={outros} escala={escala} />
              <span className="tabular w-6 shrink-0 text-right text-label">{outros}</span>
              <span className="w-16 shrink-0" />
            </li>
          )}
        </ul>
      ) : (
        <p className="px-1 py-3 text-body text-muted-foreground">Nenhuma série nesta semana.</p>
      )}

      <div className="border-t border-border px-1 pt-2">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <p className="min-w-0 flex-1 basis-48 text-label">
            Meta: {meta.min} a {meta.max} séries por músculo por semana
          </p>
          <Button
            variant="link"
            className="-mr-2 px-2 text-label"
            aria-label="Alterar meta de séries"
            onClick={() => setAlterando(true)}
          >
            Alterar
          </Button>
        </div>
        <p className="text-micro text-muted-foreground">
          Referência comum para hipertrofia; ajuste ao seu treino.
        </p>
      </div>
      <FolhaMeta aberta={alterando} aoFechar={() => setAlterando(false)} perfil={perfil} />
    </section>
  )
}

function Linha(props: {
  nome: string
  series: number
  meta: MetaSeries
  escala: number
  aoTocar: () => void
}) {
  const { nome, series, meta, escala } = props
  const selo = SELO[situacaoNaMeta(series, meta)]
  return (
    <li>
      <button
        type="button"
        onClick={props.aoTocar}
        aria-label={`${nome}: ${fmtSeries(series)}, ${selo.texto.toLowerCase()}`}
        className="flex min-h-12 w-full items-center gap-2 rounded-campo px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring active:bg-card-2"
      >
        <span className={cn('w-20 shrink-0 text-label', !series && 'text-muted-foreground')}>
          {nome}
        </span>
        <Barra series={series} escala={escala} meta={meta} />
        <span
          className={cn(
            'tabular w-6 shrink-0 text-right text-label',
            !series && 'text-muted-foreground',
          )}
        >
          {series}
        </span>
        <span
          className={cn(
            'w-16 shrink-0 rounded-full px-1.5 py-0.5 text-center text-micro',
            selo.classe,
          )}
        >
          {selo.texto}
        </span>
      </button>
    </li>
  )
}

function Barra({ series, escala, meta }: { series: number; escala: number; meta?: MetaSeries }) {
  return (
    <span className="relative h-4 min-w-0 flex-1 overflow-hidden rounded-[4px]" aria-hidden>
      {meta && (
        <span
          className="absolute inset-y-0 bg-primary/18"
          style={{
            left: `${(meta.min / escala) * 100}%`,
            width: `${((meta.max - meta.min) / escala) * 100}%`,
          }}
        />
      )}
      <span
        className="absolute inset-y-1 left-0 w-full origin-left rounded-[4px] bg-grafico-1 transition-transform duration-240 ease-saida motion-reduce:transition-none"
        style={{ transform: `scaleX(${series / escala})` }}
      />
    </span>
  )
}
