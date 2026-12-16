import { ChevronDown, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { dataCurta } from '@/dominio/datas'
import { caminhoDoExercicio, linhaDaMeta, nomeNaLinha } from '@/dominio/linhaDeCarga'
import {
  metasAtivas,
  metasBatidas,
  textoDaMeta,
  textoDoAlvo,
  type SituacaoDaMeta,
} from '@/dominio/metas'
import type { MetaCarga, Perfil } from '@/tipos'
import { ResumoMeta } from './ResumoMeta'

interface Props {
  perfil: Perfil
  situacaoDe: (meta: MetaCarga) => SituacaoDaMeta
}

export function MinhasMetas({ perfil, situacaoDe }: Props) {
  const navigate = useNavigate()
  const metas = perfil.metasCarga
  const nomeDa = (m: MetaCarga) => nomeNaLinha(perfil, m.nome, linhaDaMeta(perfil, m))
  const ativas = metasAtivas(metas).sort((a, b) => a.criadaEm.localeCompare(b.criadaEm))
  const batidas = metasBatidas(metas)
  if (!ativas.length && !batidas.length) return null

  return (
    <section className="cartao flex flex-col p-1.5" aria-labelledby="titulo-metas">
      <h2 id="titulo-metas" className="px-2.5 pt-2 pb-1 text-heading">
        Minhas metas
      </h2>
      {ativas.length > 0 && (
        <ul className="flex flex-col">
          {ativas.map((m) => (
            <li key={m.id} className="border-t border-border first:border-t-0">
              <button
                type="button"
                onClick={() => navigate(caminhoDoExercicio(perfil, linhaDaMeta(perfil, m)))}
                className="flex min-h-16 w-full items-center gap-3 rounded-campo px-2.5 py-2.5 text-left"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="line-clamp-2 text-body font-semibold">{nomeDa(m)}</span>
                    <span className="tabular shrink-0 text-body font-semibold">
                      {textoDaMeta(m)}
                    </span>
                  </span>
                  <ResumoMeta situacao={situacaoDe(m)} rotulo={`Meta de ${nomeDa(m)}`} />
                </span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      {batidas.length > 0 && (
        <details className="group border-t border-border">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-campo px-2.5 text-label [&::-webkit-details-marker]:hidden">
            Metas batidas ({batidas.length})
            <ChevronDown
              className="size-4 text-muted-foreground transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <ul className="flex flex-col gap-1 px-2.5 pb-2">
            {batidas.map((m) => (
              <li key={m.id} className="flex items-baseline justify-between gap-3 text-label">
                <span className="min-w-0 flex-1 break-words">
                  {nomeDa(m)} · <span className="tabular">{textoDoAlvo(m)}</span>
                </span>
                <span className="tabular shrink-0 text-muted-foreground">
                  {dataCurta(m.batidaEm!)}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
