import { ArrowRight, Share2 } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import type { ReactNode } from 'react'
import { DUR_BASE, EASE_SAIDA } from '@/app/movimento'
import { Capi } from '@/components/capi/Capi'
import { MapaCorpo } from '@/components/graficos/MapaCorpo'
import { MedalhaIcone } from '@/components/motivacao/MedalhaIcone'
import { NumeroContando } from '@/components/shared/NumeroContando'
import { Button } from '@/components/ui/button'
import { diaDoMes, gradeDoMes, nomeDoMes, nomeMes, somarMeses } from '@/dominio/datas'
import { fmtInteiro, fmtSeries, numeroPeso } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { NOMES_ESTAGIO } from '@/dominio/mascote'
import { medalhaPorId } from '@/dominio/medalhas'
import { textoElefantes, type ResumoMes } from '@/dominio/resumoMes'
import { cn } from '@/lib/utils'
import type { ItensEquipados, MetaSeries } from '@/tipos'
import { Elefantes } from './Elefantes'

export interface DadosCartoes {
  resumo: ResumoMes
  capi: { nome: string; itens: ItensEquipados }
  meta: MetaSeries
  compartilhando: boolean
  aoCompartilhar: () => void
  aoFechar: () => void
}

export interface CartaoResumo {
  id: string
  titulo: string
  conteudo: (dados: DadosCartoes) => ReactNode
}

const CASCATA: Variants = { visivel: { transition: { staggerChildren: 0.06 } } }
const ITEM: Variants = {
  escondido: { opacity: 0, y: 14 },
  visivel: { opacity: 1, y: 0, transition: { duration: DUR_BASE, ease: EASE_SAIDA } },
}

function Cascata({ children }: { children: ReactNode }) {
  const reduzido = useReducedMotion()
  return (
    <motion.div
      className="flex min-h-0 flex-1 flex-col justify-center gap-6"
      variants={CASCATA}
      initial={reduzido ? false : 'escondido'}
      animate="visivel"
    >
      {children}
    </motion.div>
  )
}

function Item({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={ITEM} className={className}>
      {children}
    </motion.div>
  )
}

function Bloco({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <Item className={cn('rounded-card bg-[var(--p-laranja-700)] p-4 text-white', className)}>
      {children}
    </Item>
  )
}

const Gigante = ({ children }: { children: ReactNode }) => (
  <span className="tabular block text-[clamp(4rem,24vw,6.5rem)] leading-none font-extrabold tracking-[-0.04em]">
    {children}
  </span>
)

const Frase = ({ children }: { children: ReactNode }) => (
  <span className="block text-title">{children}</span>
)

function Presenca({ resumo }: DadosCartoes) {
  const dias = new Set(resumo.diasTreinados)
  return (
    <Cascata>
      <Item>
        <p className="text-heading">{nomeMes(resumo.inicio)}</p>
        <p>
          <Frase>Você treinou</Frase>
          <Gigante>
            <NumeroContando valor={resumo.treinos} duracao={0.6} />
          </Gigante>
          <Frase>{resumo.treinos === 1 ? 'vez' : 'vezes'}</Frase>
        </p>
      </Item>
      <Bloco>
        <div
          role="img"
          aria-label={`${dias.size} ${dias.size === 1 ? 'dia com treino' : 'dias com treino'}`}
          className="grid grid-cols-7 gap-1.5 text-center"
        >
          {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
            <span key={i} className="text-label">
              {d}
            </span>
          ))}
          {gradeDoMes(resumo.inicio).map((d) => {
            const doMes = d >= resumo.inicio && d <= resumo.fim
            return (
              <span
                key={d}
                className={cn(
                  'tabular mx-auto grid size-8 place-items-center rounded-full text-label',
                  !doMes && 'invisible',
                  dias.has(d) && 'bg-[var(--p-laranja-100)] font-bold text-primary-foreground',
                )}
              >
                {diaDoMes(d)}
              </span>
            )
          })}
        </div>
      </Bloco>
    </Cascata>
  )
}

function Volume({ resumo }: DadosCartoes) {
  if (!resumo.volumeKg)
    return (
      <Cascata>
        <Item>
          <Frase>Mês de check-ins</Frase>
          <p className="mt-2 text-body">Sem séries anotadas em {nomeDoMes(resumo.inicio)}.</p>
        </Item>
      </Cascata>
    )
  const elefantes = textoElefantes(resumo.elefantes)
  const { comparacao } = resumo
  return (
    <Cascata>
      <Item>
        <Frase>Você levantou</Frase>
        <Gigante>
          <NumeroContando valor={resumo.toneladas} formatar={numeroPeso} duracao={0.6} />
        </Gigante>
        <Frase>{resumo.toneladas === 1 ? 'tonelada' : 'toneladas'}</Frase>
      </Item>
      {elefantes && (
        <Bloco className="flex flex-col gap-4 py-6">
          <Elefantes quantidade={resumo.elefantes} />
          <p className="text-center text-heading">Isso é tipo {elefantes}</p>
        </Bloco>
      )}
      {comparacao !== null && (
        <Item>
          <p className="tabular text-heading">
            {comparacao < 0 ? '−' : '+'}
            {fmtInteiro(Math.abs(comparacao))}% que {nomeDoMes(somarMeses(resumo.inicio, -1))}
          </p>
        </Item>
      )}
    </Cascata>
  )
}

function Recordes({ resumo }: DadosCartoes) {
  return (
    <Cascata>
      <Item>
        <Frase>Seus recordes</Frase>
      </Item>
      {resumo.recordes.length ? (
        <ul className="flex flex-col gap-3">
          {resumo.recordes.map((r) => (
            <li key={`${r.chave}-${r.formato}`}>
              <Bloco className="flex items-center justify-between gap-3">
                <span className="min-w-0">
                  <span className="line-clamp-2 text-heading">{r.nome}</span>
                  <span className="tabular block text-body">{r.texto}</span>
                </span>
                <span className="tabular shrink-0 text-title">{r.alta}</span>
              </Bloco>
            </li>
          ))}
        </ul>
      ) : (
        <Bloco>
          <p className="text-heading">Mês de base. Os recordes vêm aí.</p>
        </Bloco>
      )}
      {resumo.recordes.length > 0 && (
        <Item>
          <p className="text-label">
            {resumo.recordes.every((r) => r.formato === 'carga')
              ? 'Alta no 1RM estimado'
              : 'Alta no 1RM estimado, nas repetições ou no tempo'}
          </p>
        </Item>
      )}
    </Cascata>
  )
}

function Musculo({ resumo, meta }: DadosCartoes) {
  const top = resumo.musculoTop
  if (!top) return null
  return (
    <Cascata>
      <Item>
        <Frase>Músculo do mês:</Frase>
        <span className="block text-[clamp(2.75rem,14vw,4rem)] leading-tight font-extrabold tracking-[-0.03em]">
          {NOMES_GRUPO[top.grupo]}
        </span>
        <Frase>{fmtSeries(top.series)}</Frase>
      </Item>
      <Item className="rounded-card bg-card p-4 text-foreground">
        <MapaCorpo
          series={resumo.mapa}
          meta={meta}
          porSemana
          className="mx-auto w-full max-w-60 sm:max-w-72"
        />
      </Item>
    </Cascata>
  )
}

function Evolucao({ resumo, capi }: DadosCartoes) {
  const { antes, depois, xp, medalhas } = resumo.capi
  const evoluiu = depois.estagio > antes.estagio
  const conquistadas = medalhas.flatMap((id) => medalhaPorId(id) ?? []).slice(0, 4)
  const figura = (estagio: number, humor: 'feliz' | 'orgulhosa') => (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-1">
      <span className="rounded-full bg-[var(--p-laranja-100)] p-2">
        <Capi
          estagio={estagio}
          humor={humor}
          nome={capi.nome}
          itens={capi.itens}
          tamanho={evoluiu ? 104 : 150}
        />
      </span>
      <span className="text-label">{NOMES_ESTAGIO[estagio]}</span>
    </div>
  )
  return (
    <Cascata>
      <Item>
        <Frase>
          A {capi.nome}
          {evoluiu && ' evoluiu'}
        </Frase>
        <span className="tabular block text-[clamp(2.75rem,14vw,4rem)] leading-tight font-extrabold tracking-[-0.03em]">
          +<NumeroContando valor={xp} formatar={fmtInteiro} duracao={0.6} /> XP
        </span>
        {!evoluiu && (
          <Frase>
            {depois.xpParaProximo === null
              ? 'nível máximo'
              : `faltam ${fmtInteiro(depois.xpParaProximo)} para ${NOMES_ESTAGIO[depois.estagio + 1]}`}
          </Frase>
        )}
      </Item>
      <Bloco className="flex items-center justify-center gap-2 py-5">
        {evoluiu && (
          <>
            {figura(antes.estagio, 'feliz')}
            <ArrowRight className="mb-5 size-7 shrink-0" aria-label="para" />
          </>
        )}
        {figura(depois.estagio, 'orgulhosa')}
      </Bloco>
      {conquistadas.length > 0 && (
        <Item>
          <ul className="grid grid-cols-4 gap-2" aria-label="Medalhas do mês">
            {conquistadas.map((m) => (
              <li key={m.id} className="flex min-w-0 flex-col items-center gap-1 text-center">
                <MedalhaIcone nivel={m.nivel} conquistada tamanho={48} />
                <span className="text-micro leading-tight text-balance">{m.nome}</span>
              </li>
            ))}
          </ul>
        </Item>
      )}
    </Cascata>
  )
}

function Despedida({ resumo, capi, compartilhando, aoCompartilhar, aoFechar }: DadosCartoes) {
  return (
    <Cascata>
      <Item>
        <span className="block text-[clamp(2.5rem,12vw,3.5rem)] leading-tight font-extrabold tracking-[-0.03em] text-balance">
          Bora pra {nomeDoMes(somarMeses(resumo.inicio, 1))}?
        </span>
        {resumo.semanas > 0 && (
          <Frase>
            {resumo.semanas} {resumo.semanas === 1 ? 'semana seguida' : 'semanas seguidas'}
          </Frase>
        )}
      </Item>
      <Bloco className="flex justify-center">
        <span className="rounded-full bg-[var(--p-laranja-100)] p-3">
          <Capi
            estagio={resumo.capi.depois.estagio}
            humor="embalada"
            nome={capi.nome}
            itens={capi.itens}
            tamanho={150}
          />
        </span>
      </Bloco>
      <Item className="flex flex-col gap-2">
        <Button
          size="lg"
          className="bg-primary-foreground text-white"
          disabled={compartilhando}
          onClick={aoCompartilhar}
        >
          <Share2 aria-hidden /> {compartilhando ? 'Gerando imagem…' : 'Compartilhar'}
        </Button>
        <Button variant="ghost" className="text-primary-foreground" onClick={aoFechar}>
          Fechar
        </Button>
      </Item>
    </Cascata>
  )
}

export function cartoesDo(resumo: ResumoMes): CartaoResumo[] {
  const lista: (CartaoResumo | false)[] = [
    { id: 'presenca', titulo: 'Treinos do mês', conteudo: (d) => <Presenca {...d} /> },
    { id: 'volume', titulo: 'Volume do mês', conteudo: (d) => <Volume {...d} /> },
    { id: 'recordes', titulo: 'Seus recordes', conteudo: (d) => <Recordes {...d} /> },
    resumo.musculoTop !== null && {
      id: 'musculo',
      titulo: 'Músculo do mês',
      conteudo: (d) => <Musculo {...d} />,
    },
    { id: 'capi', titulo: 'Evolução da Capi', conteudo: (d) => <Evolucao {...d} /> },
    { id: 'fim', titulo: 'Próximo mês', conteudo: (d) => <Despedida {...d} /> },
  ]
  return lista.filter((c): c is CartaoResumo => c !== false)
}
