import { CalendarHeart, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { nomeMes } from '@/dominio/datas'
import { mesDe, mesesComResumo } from '@/dominio/resumoMes'
import { anosComRetrospectiva } from '@/dominio/retrospectiva'
import type { DataISO, Sessao } from '@/tipos'

const VISIVEIS = 6

export function ListaResumos({ sessoes, hoje }: { sessoes: Sessao[]; hoje: DataISO }) {
  const [todos, setTodos] = useState(false)
  const meses = useMemo(
    () =>
      mesesComResumo(sessoes, hoje).map((mes) => ({
        mes,
        treinos: sessoes.filter((s) => s.status === 'concluida' && mesDe(s.data) === mes).length,
      })),
    [sessoes, hoje],
  )
  const anos = useMemo(() => anosComRetrospectiva(sessoes), [sessoes])
  if (!meses.length && !anos.length) return null
  return (
    <section className="cartao flex flex-col gap-1 p-3" aria-labelledby="titulo-resumos">
      <h2 id="titulo-resumos" className="px-1 text-heading">
        Resumos
      </h2>
      <ul className="flex flex-col divide-y divide-border">
        {anos.map(({ ano, treinos }) => (
          <LinhaResumo
            key={ano}
            para={`/retrospectiva/${ano}`}
            titulo={`Retrospectiva de ${ano}`}
            treinos={treinos}
          />
        ))}
        {(todos ? meses : meses.slice(0, VISIVEIS)).map(({ mes, treinos }) => (
          <LinhaResumo
            key={mes}
            para={`/resumo/${mes}`}
            titulo={nomeMes(`${mes}-01`)}
            treinos={treinos}
          />
        ))}
      </ul>
      {!todos && meses.length > VISIVEIS && (
        <Button variant="link" onClick={() => setTodos(true)}>
          Ver todos os meses
        </Button>
      )}
    </section>
  )
}

function LinhaResumo({ para, titulo, treinos }: { para: string; titulo: string; treinos: number }) {
  return (
    <li>
      <Link
        to={para}
        className="flex min-h-14 items-center gap-3 rounded-campo px-1 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <CalendarHeart className="size-5 shrink-0 text-accent-text" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-body font-semibold">{titulo}</span>
          <span className="tabular block text-label text-muted-foreground">
            {treinos} {treinos === 1 ? 'treino' : 'treinos'}
          </span>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  )
}
