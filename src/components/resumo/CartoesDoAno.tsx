import { Share2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Capi } from '@/components/capi/Capi'
import { MapaCorpo } from '@/components/graficos/MapaCorpo'
import { NumeroContando } from '@/components/shared/NumeroContando'
import { Button } from '@/components/ui/button'
import { fmtKm } from '@/dominio/cardio'
import { nomeDoMes } from '@/dominio/datas'
import { fmtCarga, fmtInteiro, fmtSeries, numeroCarga, numeroPeso } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import { textoElefantes } from '@/dominio/resumoMes'
import type { Retrospectiva } from '@/dominio/retrospectiva'
import type { MetaSeries } from '@/tipos'
import { Elefantes } from './Elefantes'
import {
  Bloco,
  Cascata,
  EstagiosDaCapi,
  Frase,
  Gigante,
  Item,
  MedalhasGanhas,
  type CapiDoCartao,
} from './pecas'

export interface DadosDoAno {
  retro: Retrospectiva
  nome: string
  capi: CapiDoCartao & { estagio: number }
  meta: MetaSeries
  aoCompartilhar?: () => void
  aoFechar: () => void
}

interface CartaoDoAno {
  id: string
  titulo: string
  conteudo: ReactNode
}

const Grande = ({ children }: { children: ReactNode }) => (
  <span className="block text-[clamp(2.25rem,11vw,3.5rem)] leading-tight font-extrabold tracking-[-0.03em] break-words">
    {children}
  </span>
)

function Numero({
  antes,
  valor,
  depois,
  formatar,
  children,
}: {
  antes: string
  valor: number
  depois: string
  formatar?: (n: number) => string
  children?: ReactNode
}) {
  return (
    <Cascata>
      <Item>
        <Frase>{antes}</Frase>
        <Gigante>
          <NumeroContando valor={valor} formatar={formatar} duracao={0.6} />
        </Gigante>
        <Frase>{depois}</Frase>
      </Item>
      {children}
    </Cascata>
  )
}

const FiguraCapi = ({ capi }: { capi: DadosDoAno['capi'] }) => (
  <span className="rounded-full bg-[var(--p-laranja-100)] p-3">
    <Capi
      estagio={capi.estagio}
      humor="orgulhosa"
      nome={capi.nome}
      itens={capi.itens}
      tamanho={170}
    />
  </span>
)

export function cartoesDoAno({
  retro: r,
  nome,
  capi,
  meta,
  aoCompartilhar,
  aoFechar,
}: DadosDoAno): CartaoDoAno[] {
  const elefantes = textoElefantes(r.elefantes)
  const evoluiu = r.capi.depois.estagio > r.capi.antes.estagio
  const lista: (CartaoDoAno | false | null)[] = [
    {
      id: 'abertura',
      titulo: `O seu ${r.ano} no Bora`,
      conteudo: (
        <Cascata>
          <Item>
            <p className="text-heading break-words">{nome}</p>
            <Grande>O seu {r.ano} no Bora</Grande>
            {r.emAndamento && <Frase>até agora</Frase>}
          </Item>
          <Bloco className="flex flex-col items-center gap-2 py-6">
            <FiguraCapi capi={capi} />
            <span className="text-heading">{capi.nome}</span>
            <span className="text-label">{NOMES_ESTAGIO[capi.estagio]}</span>
          </Bloco>
        </Cascata>
      ),
    },
    r.dias > 0 && {
      id: 'dias',
      titulo: 'Dias treinados',
      conteudo: (
        <Numero antes="Você treinou" valor={r.dias} depois={r.dias === 1 ? 'dia' : 'dias'}>
          {r.mes && (
            <Bloco>
              <p className="text-heading">
                {nomeDoMes(`${r.mes.mes}-01`)} foi o mês com mais dias:{' '}
                <span className="tabular">{r.mes.dias}</span>
              </p>
            </Bloco>
          )}
        </Numero>
      ),
    },
    r.horas > 0 && {
      id: 'horas',
      titulo: 'Horas de treino',
      conteudo: (
        <Numero
          antes="Foram"
          valor={r.horas}
          depois={r.horas === 1 ? 'hora de treino' : 'horas de treino'}
        />
      ),
    },
    r.toneladas > 0 && {
      id: 'toneladas',
      titulo: 'Toneladas levantadas',
      conteudo: (
        <Numero
          antes="Você levantou"
          valor={r.toneladas}
          formatar={(n) => (r.toneladas >= 100 ? fmtInteiro(n) : numeroPeso(n))}
          depois={r.toneladas === 1 ? 'tonelada' : 'toneladas'}
        >
          {elefantes && (
            <Bloco className="flex flex-col gap-4 py-6">
              <Elefantes quantidade={r.elefantes} />
              <p className="text-center text-heading">Isso é tipo {elefantes}</p>
            </Bloco>
          )}
        </Numero>
      ),
    },
    r.favorito && {
      id: 'favorito',
      titulo: 'Exercício favorito',
      conteudo: (
        <Cascata>
          <Item>
            <Frase>Seu exercício favorito</Frase>
            <Grande>{r.favorito.nome}</Grande>
          </Item>
          <Bloco>
            <p className="tabular text-heading">{fmtSeries(r.favorito.series)} no ano</p>
          </Bloco>
        </Cascata>
      ),
    },
    r.evolucao && {
      id: 'evolucao',
      titulo: 'Maior evolução',
      conteudo: (
        <Cascata>
          <Item>
            <Frase>Sua maior evolução</Frase>
            <Gigante>+{r.evolucao.pct}%</Gigante>
          </Item>
          <Bloco>
            <p className="tabular text-heading break-words">
              {r.evolucao.nome}: de {numeroCarga(r.evolucao.deKg)} para{' '}
              {fmtCarga(r.evolucao.paraKg)}
            </p>
          </Bloco>
          <Item>
            <p className="text-label">Pelo 1RM estimado, do começo ao fim do ano</p>
          </Item>
        </Cascata>
      ),
    },
    r.musculoTop && {
      id: 'musculo',
      titulo: 'Músculo mais treinado',
      conteudo: (
        <Cascata>
          <Item>
            <Frase>Músculo mais treinado</Frase>
            <Grande>{NOMES_GRUPO[r.musculoTop.grupo]}</Grande>
            <Frase>{fmtSeries(r.musculoTop.series)}</Frase>
          </Item>
          <Item className="rounded-card bg-card p-4 text-foreground">
            <MapaCorpo
              series={r.mapa}
              meta={meta}
              porSemana
              className="mx-auto w-full max-w-60 sm:max-w-72"
            />
          </Item>
        </Cascata>
      ),
    },
    r.semanas > 0 && {
      id: 'sequencia',
      titulo: 'Maior sequência',
      conteudo: (
        <Numero
          antes="Sua maior sequência"
          valor={r.semanas}
          depois={r.semanas === 1 ? 'semana com a meta cumprida' : 'semanas com a meta cumprida'}
        />
      ),
    },
    r.cardio && {
      id: 'cardio',
      titulo: 'Cardio',
      conteudo: (
        <Numero antes="Você fez" valor={r.cardio.minutos} depois="minutos de cardio">
          {r.cardio.km > 0 && (
            <Bloco>
              <p className="tabular text-heading">{fmtKm(r.cardio.km)} no ano</p>
            </Bloco>
          )}
        </Numero>
      ),
    },
    (evoluiu || r.capi.medalhas.length > 0) && {
      id: 'capi',
      titulo: 'A Capi mudou',
      conteudo: (
        <Cascata>
          <Item>
            <Grande>
              {evoluiu ? `A ${capi.nome} mudou` : `A ${capi.nome} ganhou medalhas com você`}
            </Grande>
          </Item>
          <EstagiosDaCapi antes={r.capi.antes.estagio} depois={r.capi.depois.estagio} capi={capi} />
          <MedalhasGanhas ids={r.capi.medalhas} rotulo="Medalhas do ano" />
        </Cascata>
      ),
    },
    {
      id: 'fim',
      titulo: 'Compartilhar',
      conteudo: (
        <Cascata>
          <Item>
            <Grande>Esse foi o seu {r.ano}</Grande>
            {r.emAndamento && <Frase>até agora</Frase>}
          </Item>
          <Bloco className="flex justify-center py-6">
            <FiguraCapi capi={capi} />
          </Bloco>
          <Item className="flex flex-col gap-2">
            {aoCompartilhar && (
              <Button
                size="lg"
                className="bg-primary-foreground text-white"
                onClick={aoCompartilhar}
              >
                <Share2 aria-hidden /> Compartilhar
              </Button>
            )}
            <Button variant="ghost" className="text-primary-foreground" onClick={aoFechar}>
              Fechar
            </Button>
          </Item>
        </Cascata>
      ),
    },
  ]
  return lista.filter((c) => !!c)
}
