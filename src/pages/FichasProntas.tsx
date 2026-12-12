import { ArrowLeft, ChevronRight, Dumbbell, House } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useMemo, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { mola, molaSuave } from '@/app/movimento'
import { PreviaFicha } from '@/components/fichas/PreviaFicha'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { OpcaoRadio } from '@/components/shared/OpcaoRadio'
import { Segmentado } from '@/components/shared/Segmentado'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, usePerfil } from '@/db/consultas'
import { salvarFichaCompleta } from '@/db/repositorios'
import { hojeISO, NOMES_DIAS } from '@/dominio/datas'
import {
  diasSugeridos,
  MAX_DIAS,
  MIN_DIAS,
  montarFichaPronta,
  musculosDoTreino,
  sugerirFichas,
  TEXTO_CUIDADO,
  type Preferencias,
} from '@/dominio/fichasProntas'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { duracaoEstimadaMin } from '@/dominio/plano'
import type { FichaPronta, LocalTreino } from '@/fichas/prontas'
import {
  fichaDoRascunho,
  LETRAS,
  rascunhoDeFonte,
  type Leitura,
  type RascunhoFicha,
} from '@/importacao/tipos'
import { EXPERIENCIAS, OBJETIVOS } from '@/lib/perfil'
import { cn } from '@/lib/utils'
import { useInterceptarVoltar } from '@/nativo/voltar'
import type { DiaSemana, Perfil } from '@/tipos'

const PERGUNTAS = 3
const DIAS: DiaSemana[] = [1, 2, 3, 4, 5, 6, 7]

interface Respostas extends Omit<Preferencias, 'local'> {
  local: LocalTreino | null
}

interface EstadoSalvo {
  passo: number
  respostas: Respostas
}

export default function FichasProntas() {
  const perfil = usePerfil()
  const completa = useFichaAtiva()
  if (!perfil || completa === undefined)
    return <main className="min-h-dvh bg-background" aria-busy="true" />
  return <Assistente perfil={perfil} temFichaAtiva={completa !== null} />
}

function comuns(grupos: string[]): string {
  const nomes = grupos.map((g, i) => (i ? g.toLowerCase() : g))
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes.join('')
}

export function Assistente({ perfil, temFichaAtiva }: { perfil: Perfil; temFichaAtiva: boolean }) {
  const navigate = useNavigate()
  const reduzido = useReducedMotion()
  const salvo = useLocation().state as EstadoSalvo | null
  const [passo, setPasso] = useState(salvo?.passo ?? 0)
  const [direcao, setDirecao] = useState(1)
  const [r, setR] = useState<Respostas>(
    salvo?.respostas ?? {
      local: null,
      dias: diasSugeridos(perfil.diasPorSemana),
      objetivo: perfil.objetivo,
      experiencia: perfil.experiencia,
    },
  )
  const [vendo, setVendo] = useState<FichaPronta | null>(null)
  const [trocando, setTrocando] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const opcoes = useMemo(() => {
    if (passo < PERGUNTAS || !r.local) return []
    return sugerirFichas({ ...r, local: r.local }).map(({ ficha }) => ({
      ficha,
      rascunho: rascunhoDeFonte(montarFichaPronta(ficha, r.dias, r.experiencia), hojeISO()),
    }))
  }, [passo, r])
  const escolhida = opcoes.find((o) => o.ficha === vendo)

  function ir(para: number) {
    setDirecao(para > passo ? 1 : -1)
    setPasso(para)
  }

  function voltar() {
    if (passo > 0) ir(passo - 1)
    else if (history.length > 1) void navigate(-1)
    else void navigate('/')
  }

  useInterceptarVoltar(() => {
    if (passo === 0) return false
    ir(passo - 1)
    return true
  })

  async function usar(rascunho: RascunhoFicha) {
    setSalvando(true)
    const { ficha, treinos, exercicios } = fichaDoRascunho(rascunho, null, 'pronta')
    await salvarFichaCompleta(ficha, treinos, exercicios)
    toast.success('Ficha salva')
    void navigate('/', { replace: true })
  }

  async function editar(ficha: FichaPronta) {
    const leitura: Leitura = {
      origem: 'pronta',
      fonte: montarFichaPronta(ficha, r.dias, r.experiencia),
      naoReconhecidas: [],
      avisos: [],
    }
    await navigate('/fichas-prontas', {
      replace: true,
      state: { passo, respostas: r } satisfies EstadoSalvo,
    })
    void navigate('/importar/revisao', { state: { leitura } })
  }

  const avisoDias =
    r.dias.length > MAX_DIAS
      ? 'Deixe pelo menos um dia livre.'
      : r.dias.length < MIN_DIAS
        ? `Marque pelo menos ${MIN_DIAS} dias.`
        : null

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col bg-background px-4 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))]">
      <div className="flex h-12 items-center gap-2">
        <Button variant="ghost" size="icon" className="-ml-3" aria-label="Voltar" onClick={voltar}>
          <ArrowLeft aria-hidden />
        </Button>
        {passo < PERGUNTAS && (
          <>
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-xp-trilho"
              role="progressbar"
              aria-label="Progresso das perguntas"
              aria-valuemin={1}
              aria-valuemax={PERGUNTAS}
              aria-valuenow={passo + 1}
            >
              <motion.div
                className="h-full w-full origin-left rounded-full bg-primary"
                initial={false}
                animate={{ scaleX: (passo + 1) / PERGUNTAS }}
                transition={reduzido ? { duration: 0 } : mola}
              />
            </div>
            <span className="tabular w-10 text-right text-label text-muted-foreground">
              {passo + 1}/{PERGUNTAS}
            </span>
          </>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false} custom={direcao}>
        <motion.div
          key={passo}
          custom={direcao}
          variants={{
            entra: (d: number) => (reduzido ? { opacity: 0 } : { opacity: 0, x: 48 * d }),
            centro: { opacity: 1, x: 0 },
            sai: (d: number) => (reduzido ? { opacity: 0 } : { opacity: 0, x: -48 * d }),
          }}
          initial="entra"
          animate="centro"
          exit="sai"
          transition={reduzido ? { duration: 0.15 } : molaSuave}
          className="flex flex-1 flex-col gap-5 pt-4"
        >
          {passo === 0 && (
            <Pergunta titulo="Onde você treina?">
              <div role="radiogroup" aria-label="Onde você treina?" className="flex flex-col gap-2">
                <OpcaoLocal
                  ativo={r.local === 'academia'}
                  icone={<Dumbbell className="size-6" aria-hidden />}
                  rotulo="Academia"
                  aoEscolher={() => setR({ ...r, local: 'academia' })}
                />
                <OpcaoLocal
                  ativo={r.local === 'casa'}
                  icone={<House className="size-6" aria-hidden />}
                  rotulo="Em casa, sem equipamento"
                  aoEscolher={() => setR({ ...r, local: 'casa' })}
                />
              </div>
            </Pergunta>
          )}

          {passo === 1 && (
            <Pergunta titulo="Em quais dias?">
              <div role="group" aria-label="Em quais dias?" className="grid grid-cols-2 gap-2">
                {DIAS.map((d) => {
                  const ativo = r.dias.includes(d)
                  return (
                    <motion.button
                      key={d}
                      type="button"
                      aria-pressed={ativo}
                      whileTap={{ scale: 0.97 }}
                      transition={mola}
                      onClick={() =>
                        setR({
                          ...r,
                          dias: ativo
                            ? r.dias.filter((x) => x !== d)
                            : [...r.dias, d].sort((a, b) => a - b),
                        })
                      }
                      className={cn(
                        'h-13 rounded-campo border-2 text-body font-semibold transition-colors',
                        ativo
                          ? 'border-primary bg-primary/10 text-accent-text'
                          : 'border-transparent bg-card',
                      )}
                    >
                      {NOMES_DIAS[d].longo}
                    </motion.button>
                  )
                })}
              </div>
              <p className="min-h-5 text-label text-perigo" role="status">
                {avisoDias}
              </p>
            </Pergunta>
          )}

          {passo === 2 && (
            <Pergunta titulo="Qual é o seu momento?">
              <div role="radiogroup" aria-label="Objetivo" className="grid grid-cols-2 gap-2">
                {OBJETIVOS.map((o, i) => (
                  <OpcaoRadio
                    key={o.valor}
                    ativo={r.objetivo === o.valor}
                    onClick={() => setR({ ...r, objetivo: o.valor })}
                    className={i === OBJETIVOS.length - 1 ? 'col-span-2' : undefined}
                  >
                    <span className="block text-body font-bold">{o.titulo}</span>
                    <span className="block text-label text-muted-foreground">{o.texto}</span>
                  </OpcaoRadio>
                ))}
              </div>
              <Segmentado
                rotulo="Experiência"
                opcoes={EXPERIENCIAS.map((e) => ({ valor: e.valor, rotulo: e.titulo }))}
                valor={r.experiencia}
                aoMudar={(experiencia) => setR({ ...r, experiencia })}
              />
            </Pergunta>
          )}

          {passo === PERGUNTAS && (
            <Pergunta titulo="Fichas para você">
              <ul className="flex flex-col gap-3">
                {opcoes.map(({ ficha, rascunho }, i) => (
                  <li key={ficha.id}>
                    <CartaoFicha
                      nome={ficha.nome}
                      rascunho={rascunho}
                      melhor={i === 0}
                      aoAbrir={() => setVendo(ficha)}
                    />
                  </li>
                ))}
              </ul>
              <p className="px-1 text-label text-muted-foreground">{TEXTO_CUIDADO}</p>
            </Pergunta>
          )}
        </motion.div>
      </AnimatePresence>

      {passo < PERGUNTAS && (
        <Button
          size="lg"
          className="mt-6 w-full"
          disabled={(passo === 0 && !r.local) || (passo === 1 && avisoDias !== null)}
          onClick={() => ir(passo + 1)}
        >
          {passo === PERGUNTAS - 1 ? 'Ver fichas' : 'Continuar'}
        </Button>
      )}

      <Folha
        aberta={!!escolhida}
        aoFechar={() => setVendo(null)}
        titulo={escolhida?.ficha.nome ?? ''}
      >
        {escolhida && (
          <PreviaFicha
            rascunho={escolhida.rascunho}
            meta={perfil.diasPorSemana}
            dias={r.dias.length}
            salvando={salvando}
            aoUsar={() => (temFichaAtiva ? setTrocando(true) : void usar(escolhida.rascunho))}
            aoEditar={() => void editar(escolhida.ficha)}
          />
        )}
      </Folha>

      <Confirmar
        aberto={trocando}
        aoFechar={() => setTrocando(false)}
        aoConfirmar={() => escolhida && void usar(escolhida.rascunho)}
        titulo="Trocar a ficha ativa?"
        descricao="A atual continua guardada no Perfil."
        confirmar="Trocar"
      />
    </main>
  )
}

function Pergunta({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <>
      <h1 className="text-title">{titulo}</h1>
      {children}
    </>
  )
}

function OpcaoLocal(props: {
  ativo: boolean
  icone: ReactNode
  rotulo: string
  aoEscolher: () => void
}) {
  return (
    <OpcaoRadio
      ativo={props.ativo}
      onClick={props.aoEscolher}
      className="flex items-center gap-3 p-4"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-accent-text">
        {props.icone}
      </span>
      <span className="text-heading">{props.rotulo}</span>
    </OpcaoRadio>
  )
}

function CartaoFicha(props: {
  nome: string
  rascunho: RascunhoFicha
  melhor: boolean
  aoAbrir: () => void
}) {
  const { treinos } = props.rascunho
  const media = treinos.reduce((n, t) => n + duracaoEstimadaMin(t.exercicios), 0) / treinos.length
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.98 }}
      transition={mola}
      onClick={props.aoAbrir}
      className={cn(
        'cartao flex w-full items-center gap-2 p-4 text-left',
        props.melhor && 'ring-2 ring-primary',
      )}
    >
      <span className="min-w-0 flex-1">
        {props.melhor && (
          <span className="mb-1.5 inline-block rounded-full bg-primary/14 px-2.5 py-1 text-label font-semibold text-accent-text">
            Combina com você
          </span>
        )}
        <span className="block text-heading">{props.nome}</span>
        <span className="tabular block text-label text-muted-foreground">
          {treinos.length} treinos · cerca de {Math.round(media / 5) * 5} min
        </span>
        <span className="mt-2 flex flex-col gap-1">
          {treinos.map((t, i) => (
            <span key={t.id} className="block text-label">
              <span className="font-bold text-accent-text">{LETRAS[i]}</span>{' '}
              {comuns(musculosDoTreino(t.exercicios).map((g) => NOMES_GRUPO[g]))}
            </span>
          ))}
        </span>
      </span>
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </motion.button>
  )
}
