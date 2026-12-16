import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MapaCorpo } from '@/components/graficos/MapaCorpo'
import { SeriesPorMusculo } from '@/components/graficos/SeriesPorMusculo'
import { ListaResumos } from '@/components/resumo/ListaResumos'
import { Segmentado } from '@/components/shared/Segmentado'
import { Button } from '@/components/ui/button'
import type { FichaCompleta, Historico } from '@/db/consultas'
import { diaSemana } from '@/dominio/datas'
import {
  GRUPOS_MUSCULO,
  intervaloDo,
  metaDeSeries,
  seriesDoPeriodo,
  type PeriodoMusculos,
} from '@/dominio/musculos'
import type { DataISO, Perfil } from '@/tipos'
import { FolhaMusculo, type AlvoMusculo } from './FolhaMusculo'
import { PainelDescanso } from './PainelDescanso'

type Visao = 'series' | 'descanso'

const VISOES: { valor: Visao; rotulo: string }[] = [
  { valor: 'series', rotulo: 'Séries' },
  { valor: 'descanso', rotulo: 'Descanso' },
]

const PERIODOS: { valor: PeriodoMusculos; rotulo: string }[] = [
  { valor: 'semana', rotulo: 'Esta semana' },
  { valor: '7d', rotulo: '7 dias' },
  { valor: '30d', rotulo: '30 dias' },
]

const QUANDO: Record<PeriodoMusculos, string> = {
  semana: 'esta semana',
  '7d': 'em 7 dias',
  '30d': 'em 30 dias',
}

interface Props {
  perfil: Perfil
  ficha: FichaCompleta | null
  historico: Historico
  hoje: DataISO
}

export function PainelMusculos({ perfil, ficha, historico, hoje }: Props) {
  const [busca, setBusca] = useSearchParams()
  const visao: Visao = busca.get('ver') === 'descanso' ? 'descanso' : 'series'
  const [periodo, setPeriodo] = useState<PeriodoMusculos>('semana')
  const [alvo, setAlvo] = useState<AlvoMusculo | null>(null)
  const { sessoes, series } = historico
  const meta = metaDeSeries(perfil)

  const total = useMemo(
    () => seriesDoPeriodo(series, sessoes, periodo, hoje),
    [series, sessoes, periodo, hoje],
  )
  const gruposDaFicha = useMemo(
    () => Object.values(ficha?.exercicios ?? {}).flatMap((lista) => lista.map((e) => e.grupo)),
    [ficha],
  )
  const temTreino = sessoes.some((s) => s.status === 'concluida')
  const vazio = GRUPOS_MUSCULO.every((g) => total[g] === 0)

  return (
    <div className="flex flex-col gap-3">
      <section className="cartao flex flex-col gap-3 p-3" aria-labelledby="titulo-musculos">
        <h2 id="titulo-musculos" className="px-1 text-heading">
          Músculos
        </h2>
        <Segmentado<Visao>
          rotulo="O que mostrar"
          opcoes={VISOES}
          valor={visao}
          aoMudar={(v) =>
            setBusca({ aba: 'musculos', ...(v === 'descanso' && { ver: v }) }, { replace: true })
          }
        />
        {visao === 'descanso' ? (
          <PainelDescanso historico={historico} />
        ) : (
          <>
            <Segmentado rotulo="Período" opcoes={PERIODOS} valor={periodo} aoMudar={setPeriodo} />
            {vazio && (
              <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-2 px-1">
                <p className="text-body text-muted-foreground">
                  {avisoVazio(temTreino, periodo, hoje)}
                </p>
                {temTreino && periodo === 'semana' && (
                  <Button
                    variant="link"
                    className="-mr-2 px-2 text-label"
                    onClick={() => setPeriodo('7d')}
                  >
                    Ver 7 dias
                  </Button>
                )}
              </div>
            )}
            <MapaCorpo
              series={total}
              meta={meta}
              porSemana={periodo === '30d'}
              aoTocar={(grupo) =>
                setAlvo({
                  grupo,
                  total: total[grupo],
                  ...intervaloDo(periodo, hoje),
                  quando: QUANDO[periodo],
                  porSemana: periodo === '30d',
                })
              }
            />
            {periodo === '30d' && !vazio && (
              <p className="text-center text-label text-muted-foreground">Média por semana</p>
            )}
          </>
        )}
      </section>

      {visao === 'series' && (
        <SeriesPorMusculo
          perfil={perfil}
          series={series}
          sessoes={sessoes}
          gruposDaFicha={gruposDaFicha}
          hoje={hoje}
          aoTocar={setAlvo}
        />
      )}

      <ListaResumos sessoes={sessoes} hoje={hoje} />

      <FolhaMusculo
        alvo={alvo}
        aoFechar={() => setAlvo(null)}
        series={series}
        sessoes={sessoes}
        meta={meta}
        hoje={hoje}
      />
    </div>
  )
}

function avisoVazio(temTreino: boolean, periodo: PeriodoMusculos, hoje: DataISO): string {
  if (!temTreino) return 'Treine para ver seus músculos aqui'
  if (periodo !== 'semana') return 'Nenhuma série neste período'
  return diaSemana(hoje) === 1 ? 'Semana começando' : 'Nenhuma série esta semana'
}
