import { useNavigate } from 'react-router-dom'
import { Folha } from '@/components/shared/Folha'
import { Button } from '@/components/ui/button'
import { fmtSeries } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import {
  detalheDoMusculo,
  textoUltimaVez,
  type GrupoMusculo,
  type SerieMusculo,
  type SessaoMusculo,
} from '@/dominio/musculos'
import type { DataISO, MetaSeries } from '@/tipos'

export interface AlvoMusculo {
  grupo: GrupoMusculo
  total: number
  inicio: DataISO
  fim: DataISO
  quando: string
  porSemana?: boolean
}

interface Props {
  alvo: AlvoMusculo | null
  aoFechar: () => void
  series: SerieMusculo[]
  sessoes: SessaoMusculo[]
  meta: MetaSeries
  hoje: DataISO
}

export function FolhaMusculo({ alvo, aoFechar, ...dados }: Props) {
  return (
    <Folha
      aberta={alvo !== null}
      aoFechar={aoFechar}
      titulo={alvo ? NOMES_GRUPO[alvo.grupo] : 'Músculo'}
    >
      {alvo && <Conteudo alvo={alvo} {...dados} />}
    </Folha>
  )
}

function Conteudo({
  alvo,
  series,
  sessoes,
  meta,
  hoje,
}: Omit<Props, 'alvo' | 'aoFechar'> & { alvo: AlvoMusculo }) {
  const navigate = useNavigate()
  const { ultimaVez, exercicios } = detalheDoMusculo(
    series,
    sessoes,
    alvo.grupo,
    alvo.inicio,
    alvo.fim,
  )
  const principal = exercicios[0]
  return (
    <div className="flex flex-col gap-4 pb-2">
      <div>
        <p className="text-body">
          <span className="tabular font-semibold">
            {fmtSeries(alvo.total, alvo.porSemana)} {alvo.quando}
          </span>
          <span className="text-muted-foreground">
            {' '}
            · meta {meta.min} a {meta.max}
          </span>
        </p>
        <p className="text-label text-muted-foreground">{textoUltimaVez(ultimaVez, hoje)}</p>
      </div>
      {exercicios.length > 0 ? (
        <ul className="flex flex-col" aria-label="Exercícios com mais séries">
          {exercicios.map((e) => (
            <li
              key={e.chave}
              className="flex min-h-11 items-center justify-between gap-3 border-t border-border py-2"
            >
              <span className="min-w-0 text-body break-words">{e.nome}</span>
              <span className="tabular shrink-0 text-label text-muted-foreground">
                {fmtSeries(e.series)}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-muted-foreground">Nenhuma série neste período.</p>
      )}
      {principal && (
        <Button
          aria-label={`Ver progresso de ${principal.nome}`}
          onClick={() => navigate(`/progresso/exercicio/${encodeURIComponent(principal.chave)}`)}
        >
          Ver progresso
        </Button>
      )}
    </div>
  )
}
