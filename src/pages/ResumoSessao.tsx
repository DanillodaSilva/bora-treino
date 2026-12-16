import {
  Angry,
  Coins,
  Frown,
  Laugh,
  Meh,
  Share2,
  Smile,
  Sparkles,
  Target,
  Trophy,
  type LucideIcon,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { mola, molaSuave } from '@/app/movimento'
import { FolhaAcademias } from '@/components/academias/FolhaAcademias'
import { BotaoAcademia } from '@/components/academias/LinhaAcademia'
import { useEstreiaHumor } from '@/components/capi/estreia'
import { Capi } from '@/components/capi/Capi'
import { falaAleatoria } from '@/components/capi/falas'
import { FolhaCompartilhar } from '@/components/resumo/FolhaCompartilhar'
import { BarraXp } from '@/components/shared/BarraXp'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { ComemoracaoNivel } from '@/components/shared/ComemoracaoNivel'
import { NumeroContando } from '@/components/shared/NumeroContando'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, useHistorico, usePerfil, useSessao } from '@/db/consultas'
import { atualizarSessao } from '@/db/repositorios'
import { academiaDoTreino, academiasVisiveis } from '@/dominio/academias'
import { agora } from '@/dominio/datas'
import { fmtInteiro, fmtVolume, noExercicio } from '@/dominio/formatos'
import { formatoDaSerie } from '@/dominio/formatoSerie'
import { caminhoDoExercicio, linhaDaMeta, linhaDe, metaDaAcademia } from '@/dominio/linhaDeCarga'
import { visualValido } from '@/dominio/loja'
import { humorDa, recordesDaSessao, xpDaSessao } from '@/dominio/mascote'
import { metasBatidas, serieBateMeta, textoDoAlvo } from '@/dominio/metas'
import { moedasDaSessao } from '@/dominio/moedas'
import { e1rm, volume } from '@/dominio/progressao'
import { partesDaSerie } from '@/dominio/textoSerie'
import { configDaChave } from '@/dominio/unidades'
import { cn } from '@/lib/utils'
import { tituloDoTreino } from '@/resumo/imagemTreino'
import type { Perfil, Serie, Sessao } from '@/tipos'

const SENSACOES: { valor: NonNullable<Sessao['sensacao']>; rotulo: string; Icone: LucideIcon }[] = [
  { valor: 1, rotulo: 'Péssimo', Icone: Angry },
  { valor: 2, rotulo: 'Pesado', Icone: Frown },
  { valor: 3, rotulo: 'Normal', Icone: Meh },
  { valor: 4, rotulo: 'Bom', Icone: Smile },
  { valor: 5, rotulo: 'Ótimo', Icone: Laugh },
]

function minutos(sessao: Sessao): number {
  if (!sessao.inicio || !sessao.fim) return 0
  return Math.max(
    0,
    Math.round((new Date(sessao.fim).getTime() - new Date(sessao.inicio).getTime()) / 60000),
  )
}

function textoDoRecorde(r: Serie & { linha?: string }, perfil: Perfil | null | undefined): string {
  const { carga, quantidade } = partesDaSerie(r, configDaChave(perfil, linhaDe(r)))
  return quantidade === null ? carga : `${carga} × ${quantidade}`
}

const fmtMin = (n: number) => `${Math.round(n)} min`
const fmtKg = (n: number) => fmtVolume(n)
const fmtXp = (n: number) => `+${Math.round(n)} XP`

export default function ResumoSessao() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const reduzido = useReducedMotion()
  const dados = useSessao(id)
  const historico = useHistorico()
  const perfil = usePerfil()
  const ficha = useFichaAtiva()
  const recemConcluida = (location.state as { concluida?: boolean } | null)?.concluida === true
  const [comemorou, setComemorou] = useState(false)
  const [compartilhando, setCompartilhando] = useState(false)
  const [corrigindo, setCorrigindo] = useState(false)
  const [notas, setNotas] = useState<string | null>(null)

  const calculo = useMemo(() => {
    if (!dados || !historico || !id) return null
    const xp = xpDaSessao(
      {
        sessoes: historico.sessoes,
        series: historico.series,
        diasPorSemana: perfil?.diasPorSemana ?? 3,
      },
      id,
    )
    const recordes = recordesDaSessao(id, historico.sessoes, historico.series)
    const humor = humorDa({
      sessoes: historico.sessoes,
      series: historico.series,
      diasPorSemana: perfil?.diasPorSemana ?? 3,
      treinos: ficha?.treinos ?? [],
      trocas: perfil?.trocasDeDia,
      agora: agora(),
    })
    const moedas = moedasDaSessao(historico.sessoes, perfil?.diasPorSemana ?? 3, id)
    return { xp, recordes, humor, moedas, fala: falaAleatoria(humor) }
  }, [dados, historico, perfil, ficha, id])
  const daImagem = useMemo(() => {
    if (!dados || !calculo) return null
    const { sessao, series } = dados
    const letra = ficha?.treinos.find((t) => t.id === sessao.treinoId)?.letra
    return {
      treino: {
        data: sessao.data,
        titulo: tituloDoTreino(sessao.nomeTreino, letra),
        minutos: minutos(sessao),
        series: series.filter((s) => s.feita).length,
        volumeKg: volume(series).volumeKg,
        recordes: calculo.recordes.map((r) => ({
          nome: r.nomeExercicio,
          texto: textoDoRecorde(r, perfil),
        })),
      },
      capi: {
        estagio: calculo.xp.depois.estagio,
        nome: perfil?.nomeMascote ?? 'Capi',
        itens: visualValido(perfil?.visual, perfil?.compras),
      },
    }
  }, [dados, calculo, ficha, perfil])
  const estreia = useEstreiaHumor(calculo?.humor ?? 'feliz')

  if (dados === undefined || historico === undefined || perfil === undefined) {
    return <main className="min-h-dvh bg-background" aria-busy="true" />
  }
  if (dados === null) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-lg place-items-center bg-background px-4">
        <Vazio titulo="Treino não encontrado" texto="Ele pode ter sido desfeito.">
          <Button onClick={() => navigate('/', { replace: true })}>Voltar para o início</Button>
        </Vazio>
      </main>
    )
  }
  if (dados.sessao.status !== 'concluida')
    return <Navigate to={`/sessao/${dados.sessao.id}`} replace />
  if (!calculo) return <main className="min-h-dvh bg-background" aria-busy="true" />

  const { sessao, series } = dados
  const { xp, recordes, humor, moedas, fala } = calculo
  const feitas = series.filter((s) => s.feita).length
  const vol = volume(series).volumeKg
  const subiu = xp.depois.estagio > xp.antes.estagio
  const checkin = sessao.tipo === 'checkin'
  const nomeMascote = perfil?.nomeMascote ?? 'Capi'
  const visual = visualValido(perfil?.visual, perfil?.compras)
  const metas = metasBatidas(perfil?.metasCarga).filter(
    (m) =>
      m.batidaEm === sessao.data &&
      metaDaAcademia(perfil, m, sessao.academiaId) &&
      series.some((s) => s.chave === m.chave && serieBateMeta(s, m)),
  )
  const academia = checkin ? null : academiaDoTreino(perfil, sessao.academiaId)
  const textoNotas = notas ?? sessao.notas ?? ''

  function salvarNotas() {
    if (notas === null) return
    void atualizarSessao(sessao.id, { notas: notas.trim() || null })
  }

  const entrada = (i: number) => ({
    initial: reduzido ? { opacity: 0 } : { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: { ...molaSuave, delay: i * 0.04 },
  })

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <header className="mb-4">
        <p className="text-label text-sucesso">Treino concluído</p>
        <h1 className="text-title">{sessao.nomeTreino}</h1>
        {academia &&
          (academiasVisiveis(perfil).length > 1 ? (
            <BotaoAcademia nome={academia.nome} aoAbrir={() => setCorrigindo(true)} />
          ) : (
            <p className="text-label text-muted-foreground">{academia.nome}</p>
          ))}
      </header>

      <div className="flex flex-col gap-3">
        {!checkin && (
          <motion.section
            {...entrada(0)}
            className="cartao grid grid-cols-2 gap-2 p-3"
            aria-label="Números do treino"
          >
            <CartaoNumero
              rotulo="Duração"
              valor={<NumeroContando valor={minutos(sessao)} formatar={fmtMin} />}
            />
            <CartaoNumero
              rotulo="Séries"
              valor={
                <>
                  <NumeroContando valor={feitas} />
                  <span className="text-muted-foreground"> / {series.length}</span>
                </>
              }
            />
            <CartaoNumero rotulo="Volume" valor={<NumeroContando valor={vol} formatar={fmtKg} />} />
            <CartaoNumero
              rotulo="Recordes"
              destaque={recordes.length > 0 ? 'recorde' : undefined}
              valor={
                <span className="inline-flex items-center gap-1">
                  {recordes.length > 0 && <Sparkles className="size-4" aria-hidden />}
                  <NumeroContando valor={recordes.length} />
                </span>
              }
            />
          </motion.section>
        )}

        {metas.map((m) => (
          <motion.section
            key={m.id}
            {...entrada(1)}
            className="cartao flex flex-col gap-3 p-4"
            aria-label="Meta batida"
          >
            <div className="flex items-start gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-[color-mix(in_oklab,var(--capi-ouro)_22%,var(--card))] text-recorde">
                <Target className="size-6" aria-hidden />
              </span>
              <h2 className="min-w-0 self-center text-heading break-words">
                Meta batida: {textoDoAlvo(m)} {noExercicio(m.nome)}
              </h2>
            </div>
            <Button
              variant="secondary"
              onClick={() =>
                navigate(caminhoDoExercicio(perfil, linhaDaMeta(perfil, m)), {
                  state: { novaMeta: true },
                })
              }
            >
              Nova meta
            </Button>
          </motion.section>
        ))}

        {recordes.length > 0 && (
          <motion.section {...entrada(1)} className="cartao p-4" aria-labelledby="titulo-recordes">
            <h2 id="titulo-recordes" className="mb-2 flex items-center gap-2 text-heading">
              <Trophy className="size-5 text-recorde" aria-hidden /> Recordes
            </h2>
            <ul className="flex flex-col gap-2">
              {recordes.map((r) => {
                const est = formatoDaSerie(r) === 'carga' ? e1rm(r.cargaKg, r.reps) : null
                return (
                  <li key={r.id} className="rounded-campo bg-card-2 px-3 py-2.5">
                    <p className="truncate text-body font-semibold">{r.nomeExercicio}</p>
                    <p className="tabular text-label text-muted-foreground">
                      {textoDoRecorde(r, perfil)}
                      {est !== null && ` · 1RM est. ${fmtInteiro(est)} kg`}
                    </p>
                  </li>
                )
              })}
            </ul>
          </motion.section>
        )}

        <motion.section {...entrada(2)} className="cartao p-4" aria-labelledby="titulo-xp">
          <h2 id="titulo-xp" className="sr-only">
            Experiência ganha
          </h2>
          <div className="flex items-center gap-3">
            <Capi
              estagio={xp.depois.estagio}
              humor={humor}
              estreia={estreia}
              tamanho={96}
              nome={nomeMascote}
              itens={visual}
              className="-my-2 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <motion.p
                className="tabular text-title text-accent-text"
                initial={reduzido ? { opacity: 0 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduzido ? { duration: 0.15 } : { ...mola, delay: 0.3 }}
                aria-label={`Mais ${xp.ganho} de experiência`}
              >
                <NumeroContando valor={xp.ganho} formatar={fmtXp} />
              </motion.p>
              <p className="text-body text-muted-foreground">
                {xp.ganho > 0 ? fala : 'Hoje já tinha contado. Treino extra é bônus de saúde!'}
              </p>
            </div>
          </div>
          <BarraXp
            className="mt-3"
            atual={xp.depois.xpNoEstagio}
            total={xp.depois.tamanhoEstagio}
            animarDe={subiu ? 0 : xp.antes.xpNoEstagio}
          />
        </motion.section>

        <CartaoMoedas
          ganho={moedas.ganho}
          linhas={
            moedas.ganho > 0 && moedas.detalhe
              ? [
                  ['Treino concluído', moedas.detalhe.treino],
                  [`${moedas.detalhe.diasSeguidos} dias seguidos`, moedas.detalhe.sequencia],
                  ['Meta da semana', moedas.detalhe.meta],
                  ['Cardio', moedas.detalhe.cardio],
                ]
              : []
          }
          animacao={entrada(3)}
        />

        <motion.section {...entrada(3)} className="cartao p-4" aria-labelledby="titulo-sensacao">
          <h2 id="titulo-sensacao" className="text-heading">
            Como foi o treino?
          </h2>
          <p className="mb-3 text-label text-muted-foreground">Opcional</p>
          <div
            className="grid grid-cols-5 gap-1"
            role="radiogroup"
            aria-labelledby="titulo-sensacao"
          >
            {SENSACOES.map(({ valor, rotulo, Icone }) => {
              const ativo = sessao.sensacao === valor
              return (
                <motion.button
                  key={valor}
                  type="button"
                  role="radio"
                  aria-checked={ativo}
                  aria-label={rotulo}
                  whileTap={{ scale: 0.92 }}
                  transition={mola}
                  onClick={() =>
                    void atualizarSessao(sessao.id, { sensacao: ativo ? null : valor })
                  }
                  className={cn(
                    'flex min-h-16 flex-col items-center justify-center gap-1 rounded-campo text-micro transition-colors',
                    ativo ? 'bg-primary/14 text-accent-text' : 'text-muted-foreground',
                  )}
                >
                  <Icone className="size-7" strokeWidth={ativo ? 2.25 : 1.75} aria-hidden />
                  {rotulo}
                </motion.button>
              )
            })}
          </div>
          <label className="mt-3 flex flex-col gap-1.5">
            <span className="text-label">Notas</span>
            <textarea
              value={textoNotas}
              maxLength={500}
              rows={3}
              onChange={(e) => setNotas(e.target.value)}
              onBlur={salvarNotas}
              placeholder="Algo para lembrar na próxima?"
              className="rounded-campo border border-input bg-transparent px-3 py-2.5 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </label>
        </motion.section>

        <Button
          size="lg"
          variant="secondary"
          className="mt-1"
          onClick={() => setCompartilhando(true)}
        >
          <Share2 aria-hidden /> Compartilhar
        </Button>
        <Button
          size="lg"
          onClick={() => {
            salvarNotas()
            if (!recemConcluida && history.length > 1) navigate(-1)
            else navigate('/', { replace: true })
          }}
        >
          Pronto
        </Button>
      </div>

      <FolhaAcademias
        aberta={corrigindo}
        aoFechar={() => setCorrigindo(false)}
        perfil={perfil}
        atual={academia?.id}
        aoEscolher={(id) => void atualizarSessao(sessao.id, { academiaId: id })}
        titulo="Onde foi este treino?"
        comNova={false}
      />

      {daImagem && (
        <FolhaCompartilhar
          {...daImagem}
          aberta={compartilhando}
          aoFechar={() => setCompartilhando(false)}
        />
      )}

      <ComemoracaoNivel
        aberta={recemConcluida && subiu && !comemorou}
        de={xp.antes.estagio}
        para={xp.depois.estagio}
        nome={nomeMascote}
        itens={visual}
        aoFechar={() => setComemorou(true)}
      />
    </main>
  )
}

function CartaoMoedas({
  ganho,
  linhas,
  animacao,
}: {
  ganho: number
  linhas: [string, number][]
  animacao: object
}) {
  const visiveis = linhas.filter(([, v]) => v > 0)
  return (
    <motion.section {...animacao} className="cartao p-4" aria-labelledby="titulo-moedas">
      <h2 id="titulo-moedas" className="flex items-center gap-2 text-heading">
        <Coins className="size-5 text-recorde" aria-hidden />
        {ganho > 0 ? `+${fmtInteiro(ganho)} ${ganho === 1 ? 'moeda' : 'moedas'}` : 'Moedas'}
      </h2>
      {visiveis.length > 0 ? (
        <ul className="mt-2 flex flex-col">
          {visiveis.map(([rotulo, valor]) => (
            <li
              key={rotulo}
              className="tabular flex min-h-9 items-center justify-between border-t border-border text-body"
            >
              <span className="text-muted-foreground">{rotulo}</span>
              <span className="font-semibold">+{fmtInteiro(valor)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 text-body text-muted-foreground">
          As moedas de hoje já foram contadas no outro treino do dia.
        </p>
      )}
    </motion.section>
  )
}
