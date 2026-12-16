import { useMemo, useState } from 'react'
import { Corpo } from '@/components/graficos/MapaCorpo'
import { Folha } from '@/components/shared/Folha'
import type { Historico } from '@/db/consultas'
import { hojeISO } from '@/dominio/datas'
import { fmtPct, fmtSeries } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import type { GrupoMusculo } from '@/dominio/musculos'
import {
  NOMES_ESTADO,
  quandoFoi,
  recuperacaoDosMusculos,
  textoDoPronto,
  type EstadoMusculo,
  type Recuperacao,
} from '@/dominio/recuperacao'
import { useAgora } from '@/lib/useAgora'

const CORES: Record<EstadoMusculo, string> = {
  descansado: 'var(--descanso-pronto)',
  quase: 'var(--descanso-quase)',
  cansado: 'var(--descanso-cansado)',
}
const LEGENDA = (Object.keys(CORES) as EstadoMusculo[]).map((e) => ({
  cor: CORES[e],
  rotulo: NOMES_ESTADO[e],
}))

const textoDoEstado = (r: Recuperacao, agora: Date) =>
  [NOMES_ESTADO[r.estado], textoDoPronto(r, agora)].filter(Boolean).join(' · ')

export function PainelDescanso({ historico }: { historico: Historico }) {
  const agora = useAgora(60_000)
  const [alvo, setAlvo] = useState<GrupoMusculo | null>(null)
  const recuperacao = useMemo(
    () => recuperacaoDosMusculos(historico.series, historico.sessoes, agora),
    [historico, agora],
  )
  const lista = Object.values(recuperacao).sort(
    (a, b) =>
      a.descanso - b.descanso || NOMES_GRUPO[a.grupo].localeCompare(NOMES_GRUPO[b.grupo], 'pt-BR'),
  )

  return (
    <>
      <Corpo
        pintar={(grupo) => ({
          cor: CORES[recuperacao[grupo].estado],
          texto: textoDoEstado(recuperacao[grupo], agora),
        })}
        legenda={LEGENDA}
        aoTocar={setAlvo}
      />
      <p className="px-1 text-label text-muted-foreground">
        É uma estimativa pelo tempo e pelas séries. Conta só o músculo principal de cada exercício.
        Se doer, fale com um profissional.
      </p>
      <ul className="flex flex-col divide-y divide-border" aria-label="Descanso por músculo">
        {lista.map((r) => (
          <li key={r.grupo}>
            <button
              type="button"
              onClick={() => setAlvo(r.grupo)}
              className="flex min-h-12 w-full items-center gap-3 rounded-campo px-1 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className="size-3 shrink-0 rounded-[4px]"
                style={{ background: CORES[r.estado] }}
                aria-hidden
              />
              <span className="shrink-0 text-body font-semibold">{NOMES_GRUPO[r.grupo]}</span>
              <span className="min-w-0 flex-1 text-right text-label text-balance text-muted-foreground">
                {textoDoEstado(r, agora)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <Folha
        aberta={alvo !== null}
        aoFechar={() => setAlvo(null)}
        titulo={alvo ? NOMES_GRUPO[alvo] : 'Músculo'}
      >
        {alvo && <Detalhe recuperacao={recuperacao[alvo]} agora={agora} />}
      </Folha>
    </>
  )
}

function Detalhe({ recuperacao: r, agora }: { recuperacao: Recuperacao; agora: Date }) {
  const hoje = hojeISO(agora)
  return (
    <div className="flex flex-col gap-3 pb-2">
      <p className="text-body">
        <span className="tabular font-semibold">{fmtPct(r.descanso)}</span>
        <span className="text-muted-foreground"> · {textoDoEstado(r, agora)}</span>
      </p>
      {r.treinos.length > 0 ? (
        <ul className="flex flex-col" aria-label="Treinos que pesaram na conta">
          {r.treinos.map((t) => (
            <li
              key={t.sessaoId}
              className="tabular flex min-h-11 items-center border-t border-border py-2 text-body"
            >
              {quandoFoi(t.data, hoje)}, {fmtSeries(t.series)}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-muted-foreground">Nenhum treino recente pesa na conta.</p>
      )}
    </div>
  )
}
