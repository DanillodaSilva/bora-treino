import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  CirclePlay,
  Ellipsis,
  NotebookPen,
  PersonStanding,
  Plus,
  Repeat2,
  Scale,
  SkipForward,
  Timer,
  TrendingUp,
  X,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { mola, molaSuave } from '@/app/movimento'
import { sincronizar } from '@/app/useRegistroRapido'
import { FolhaAcademias } from '@/components/academias/FolhaAcademias'
import { BotaoAcademia } from '@/components/academias/LinhaAcademia'
import { Confirmar } from '@/components/shared/Confirmar'
import { CronometroDescanso } from '@/components/shared/CronometroDescanso'
import { DicaVolume } from '@/components/shared/DicaVolume'
import { Folha } from '@/components/shared/Folha'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { OpcaoMenu } from '@/components/shared/OpcaoMenu'
import { Stepper } from '@/components/shared/Stepper'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SaidasParado } from '@/components/estagnacao/SaidasParado'
import { CabecalhoConjunto, RodadasConjunto } from '@/components/sessao/Conjunto'
import { FolhaPermissaoDescanso } from '@/components/sessao/FolhaPermissaoDescanso'
import { FolhaRegistro } from '@/components/sessao/FolhaRegistro'
import { FolhaComoFazer } from '@/components/capi/treino/FolhaComoFazer'
import { guiaDoExercicio } from '@/components/capi/treino/guias'
import { FolhaTrocar } from '@/components/sessao/FolhaTrocar'
import { salvarComoRegistrar } from '@/db/comoRegistrar'
import {
  useHistoricoAoAbrir,
  useHistoricoChaves,
  usePerfil,
  useSessao,
  type HistoricoChave,
} from '@/db/consultas'
import {
  adicionarExercicioNaSessao,
  adicionarSerie,
  ajustarSerie,
  apagarSerie,
  marcarSerie,
  atualizarSerie,
  atualizarSessao,
  cancelarSessao,
  concluirSessao,
  ignorarPesoDoCorpo,
  pularExercicio,
  restaurarSeries,
  desfazerAcademia,
  desfazerTroca,
  obterPerfil,
  trocarAcademiaDaSessao,
  trocarExercicio,
} from '@/db/repositorios'
import { academiaDoTreino } from '@/dominio/academias'
import { agora, hojeISO } from '@/dominio/datas'
import { pctDoCorpo, usaPesoDoCorpo } from '@/dominio/corpoNaSerie'
import { exerciciosParados } from '@/dominio/estagnacao'
import { alvoDeTempo, formatoDaSerie } from '@/dominio/formatoSerie'
import { fmtFaixa } from '@/dominio/formatos'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { linhaDeCarga, metaDaAcademia } from '@/dominio/linhaDeCarga'
import { metasAtivas, serieBateMeta } from '@/dominio/metas'
import { moedasCardio, OPCOES_CARDIO } from '@/dominio/moedas'
import {
  ehRecorde,
  melhorDeDuas,
  sugestaoCarga,
  sugestaoTempo,
  textoUltima,
} from '@/dominio/progressao'
import {
  configDaChave,
  fmtNaUnidade,
  formatoDoRegistro,
  naUnidade,
  planoNaUnidade,
  ultimaNoFormato,
  unidadeDaCarga,
} from '@/dominio/unidades'
import { avisoDescanso } from '@/dominio/descanso'
import { agruparConjuntos, depoisDeMarcar, DESCANSO_PADRAO, ordemDeExecucao } from '@/dominio/ordem'
import { cn } from '@/lib/utils'
import { registroRapidoDisponivel, simulandoRegistroRapido } from '@/nativo/registroRapido'
import { useInterceptarVoltar } from '@/nativo/voltar'
import { vibrar } from '@/nativo/vibrar'
import { sincronizarAgora } from '@/nuvem/motor'
import { useFolhaAcademia } from '@/store/academia'
import { lerCronometro, useCronometroSerie } from '@/store/cronometroSerie'
import { useDescanso } from '@/store/descanso'
import { MS_SELO_VOLUME, useRegistroRapido } from '@/store/registroRapido'
import type { ExercicioPlano, Serie } from '@/tipos'

interface Bloco {
  ordem: number
  nome: string
  chave: string
  grupo: Serie['grupo']
  plano: ExercicioPlano | null
  series: Serie[]
  feitas: number
  trocado: boolean
  tempo: boolean
  conjunto: string | null
  descansoSeg: number | null
}

interface Grupo {
  ordem: number
  membros: Bloco[]
  feitas: number
  total: number
}

const MS_ABRIR_LINHA = 280

function cronometro(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = String(total % 60).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${String(m).padStart(2, '0')}:${s}`
}

function alvo(bloco: Bloco, curto: boolean): string {
  const p = bloco.plano
  const faixa = p && fmtFaixa(p)
  const n = curto ? bloco.series.length : p?.series
  const series = faixa ? `${n} × ${faixa}` : `${bloco.series.length} séries`
  return `${series} · ${p?.descansoSeg ?? DESCANSO_PADRAO} s`
}

function recordesPorBloco(
  blocos: Bloco[],
  historico: Record<string, HistoricoChave>,
  linhaDa: (chave: string) => string,
): Set<string> {
  const ids = new Set<string>()
  for (const b of blocos) {
    const anteriores = historico[linhaDa(b.chave)]?.anteriores ?? []
    let melhor: Serie | null = null
    for (const s of b.series) {
      if (!s.feita || !ehRecorde(s, anteriores)) continue
      melhor = melhor ? melhorDeDuas(melhor, s) : s
    }
    if (melhor) ids.add(melhor.id)
  }
  return ids
}

function useRelogio(intervaloMs: number) {
  const [t, setT] = useState(() => agora().getTime())
  useEffect(() => {
    const id = setInterval(() => setT(agora().getTime()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return t
}

export default function Sessao() {
  const { id } = useParams()
  const navigate = useNavigate()
  const reduzido = useReducedMotion()
  const dados = useSessao(id)
  const perfil = usePerfil()
  const series = useMemo(() => dados?.series ?? [], [dados])
  const [versaoHistorico, setVersaoHistorico] = useState(0)
  const academiaId = dados?.sessao.academiaId
  const linhaDa = useCallback(
    (chave: string) => linhaDeCarga(perfil, chave, academiaId),
    [perfil, academiaId],
  )
  const historico = useHistoricoChaves(
    id,
    series.map((s) => linhaDa(s.chave)),
    versaoHistorico,
  )
  const iniciarDescanso = useDescanso((s) => s.iniciar)
  const encerrarDescanso = useDescanso((s) => s.encerrar)
  const instante = useRelogio(1000)
  const peloVolume = useRegistroRapido((s) => s.peloVolume)
  const simulado = useRef(false)
  const [concluiuAqui, setConcluiuAqui] = useState(false)

  useEffect(() => {
    const ids = Object.keys(peloVolume)
    if (!ids.length) return
    const id = setTimeout(() => useRegistroRapido.getState().limparPeloVolume(), MS_SELO_VOLUME)
    return () => clearTimeout(id)
  }, [peloVolume])

  useEffect(() => {
    if (simulado.current || !series.length || !simulandoRegistroRapido()) return
    simulado.current = true
    const feitas = series.filter((s) => s.feita).slice(-2)
    useRegistroRapido.getState().marcarPeloVolume(feitas.map((s) => s.id))
  }, [series])

  const [abertos, setAbertos] = useState<Record<number, boolean | undefined>>({})
  const [linhas, setLinhas] = useState<Record<number, string | null | undefined>>({})
  const [rolarPara, setRolarPara] = useState<string | null>(null)
  const [explosoes, setExplosoes] = useState<Record<string, number>>({})
  const [menu, setMenu] = useState<number | null>(null)
  const [vendoParado, setVendoParado] = useState<number | null>(null)
  const [trocando, setTrocando] = useState<number | null>(null)
  const [observando, setObservando] = useState<number | null>(null)
  const [ensinando, setEnsinando] = useState<string | null>(null)
  const [registrando, setRegistrando] = useState<{ ordem: number; corpo?: boolean } | null>(null)
  const [trocarCronometro, setTrocarCronometro] = useState<string | null>(null)
  const [adicionando, setAdicionando] = useState(false)
  const [concluindo, setConcluindo] = useState(false)
  const [saindo, setSaindo] = useState(false)
  const folhaAcademia = useFolhaAcademia()
  const [cancelando, setCancelando] = useState(false)
  const [cancelou, setCancelou] = useState(false)
  useInterceptarVoltar(() => {
    setSaindo(true)
    return true
  })

  const blocos = useMemo<Bloco[]>(() => {
    const porOrdem = new Map<number, Serie[]>()
    for (const s of series)
      porOrdem.set(s.ordemExercicio, [...(porOrdem.get(s.ordemExercicio) ?? []), s])
    return [...porOrdem.entries()]
      .sort(([a], [b]) => a - b)
      .map(([ordem, lista]) => {
        const ordenadas = [...lista].sort((a, b) => a.ordem - b.ordem)
        const primeira = ordenadas[0]
        const atual = ordenadas.find((s) => !s.feita) ?? primeira
        const exercicioId = ordenadas.find((s) => s.exercicioId)?.exercicioId
        const plano = dados?.exercicios.find((e) => e.id === exercicioId) ?? null
        return {
          ordem,
          nome: atual.nomeExercicio,
          chave: atual.chave,
          grupo: atual.grupo,
          plano,
          conjunto: atual.conjunto ?? null,
          descansoSeg: plano?.descansoSeg ?? null,
          series: ordenadas,
          feitas: ordenadas.filter((s) => s.feita).length,
          trocado: ordenadas.some((s) => !!s.trocadoDe),
          tempo: formatoDaSerie(atual) === 'tempo',
        }
      })
  }, [series, dados])

  const grupos = useMemo<Grupo[]>(
    () =>
      agruparConjuntos(blocos).map((membros) => ({
        ordem: membros[0].ordem,
        membros,
        feitas: membros.reduce((n, b) => n + b.feitas, 0),
        total: membros.reduce((n, b) => n + b.series.length, 0),
      })),
    [blocos],
  )

  useEffect(() => {
    if (!rolarPara) return
    const id = setTimeout(() => {
      document
        .querySelector(`[data-serie="${CSS.escape(rolarPara)}"]`)
        ?.scrollIntoView({ block: 'center', behavior: reduzido ? 'auto' : 'smooth' })
      setRolarPara(null)
    }, MS_ABRIR_LINHA)
    return () => clearTimeout(id)
  }, [rolarPara, reduzido])

  const recordes = useMemo(
    () => (historico ? recordesPorBloco(blocos, historico, linhaDa) : new Set<string>()),
    [blocos, historico, linhaDa],
  )

  const historicoInteiro = useHistoricoAoAbrir()
  const parados = useMemo(
    () =>
      new Map(
        historicoInteiro && perfil
          ? exerciciosParados(
              dados?.exercicios ?? [],
              historicoInteiro,
              perfil,
              hojeISO(),
              dados?.sessao.academiaId,
            ).map((p) => [p.plano.chave, p] as const)
          : [],
      ),
    [historicoInteiro, perfil, dados],
  )

  const metas = useMemo(
    () => metasAtivas(perfil?.metasCarga).filter((m) => metaDaAcademia(perfil, m, academiaId)),
    [perfil, academiaId],
  )
  const bateramMeta = useMemo(
    () =>
      new Set(
        metas.flatMap(
          (m) =>
            blocos.flatMap((b) => b.series).find((s) => s.chave === m.chave && serieBateMeta(s, m))
              ?.id ?? [],
        ),
      ),
    [metas, blocos],
  )

  if (dados === undefined || cancelou) {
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
  if (dados.sessao.status === 'concluida') {
    return (
      <Navigate
        to={`/sessao/${dados.sessao.id}/resumo`}
        replace
        state={{ concluida: concluiuAqui }}
      />
    )
  }

  const { sessao } = dados
  const academia = academiaDoTreino(perfil, sessao.academiaId)
  const atual = grupos.find((g) => g.feitas < g.total)?.ordem ?? null
  const total = series.length
  const feitas = series.filter((s) => s.feita).length

  function grupoAberto(g: Grupo): boolean {
    return abertos[g.ordem] ?? g.ordem === atual
  }

  function proximaDoGrupo(g: Grupo): Serie | null {
    return ordemDeExecucao(g.membros).find((p) => !p.serie.feita)?.serie ?? null
  }

  function linhaAberta(g: Grupo): string | null {
    const escolhida = linhas[g.ordem]
    if (escolhida !== undefined) return escolhida
    return g.ordem === atual ? (proximaDoGrupo(g)?.id ?? null) : null
  }

  function iniciarTempo(serie: Serie) {
    const { serieId } = useCronometroSerie.getState()
    const outra = series.some((s) => s.id === serieId && !s.feita && s.id !== serie.id)
    if (outra) return setTrocarCronometro(serie.id)
    comecarCronometro(serie.id)
  }

  function comecarCronometro(serieId: string) {
    encerrarDescanso()
    useCronometroSerie.getState().iniciar(serieId)
  }

  async function pararQueEstaRodando() {
    const { serieId, inicioEm, encerrar } = useCronometroSerie.getState()
    const { contagem, segundos } = lerCronometro(inicioEm, agora().getTime())
    encerrar()
    if (!serieId || contagem > 0 || segundos < 1) return
    await atualizarSerie(serieId, { segundos })
    await marcarSerie(serieId, true)
  }

  function aoMarcada(g: Grupo, b: Bloco, serie: Serie, feita: boolean) {
    if (!feita) return
    const anteriores = historico?.[linhaDa(b.chave)]?.anteriores ?? []
    const outras = b.series.filter((s) => s.feita && s.id !== serie.id)
    const bateu = metas.some(
      (m) =>
        m.chave === b.chave &&
        serieBateMeta({ ...serie, feita: true }, m) &&
        !outras.some((s) => serieBateMeta(s, m)),
    )
    if (bateu || (anteriores.length && ehRecorde(serie, [...anteriores, ...outras]))) {
      vibrar.sucesso()
      setExplosoes((e) => ({ ...e, [serie.id]: (e[serie.id] ?? 0) + 1 }))
    }
    const { descansoSeg, proxima } = depoisDeMarcar(g.membros, serie.id)
    if (descansoSeg === null) encerrarDescanso()
    else iniciarDescanso(sessao.id, descansoSeg, avisoDescanso(blocos, serie.id))
    setLinhas((l) => ({ ...l, [g.ordem]: proxima?.serie.id ?? null }))
    if (!proxima) setAbertos((a) => ({ ...a, [g.ordem]: undefined }))
    if (g.membros.length > 1) setRolarPara(proxima?.serie.id ?? null)
  }

  async function concluir(cardioMin: number | null) {
    setConcluiuAqui(true)
    useCronometroSerie.getState().encerrar()
    await concluirSessao(sessao.id, cardioMin)
    void sincronizarAgora()
    encerrarDescanso()
    vibrar.sucesso()
    navigate(`/sessao/${sessao.id}/resumo`, { replace: true, state: { concluida: true } })
  }

  async function cancelar() {
    setCancelou(true)
    useCronometroSerie.getState().encerrar()
    if (registroRapidoDisponivel()) await sincronizar().catch(() => undefined)
    const apagou = await cancelarSessao(sessao.id)
    if (!apagou) {
      setCancelou(false)
      return
    }
    void sincronizarAgora()
    encerrarDescanso()
    navigate('/', { replace: true })
    toast('Treino cancelado')
  }

  async function pular(ordem: number) {
    const removidas = await pularExercicio(sessao.id, ordem)
    if (!removidas.length) return
    toast('Exercício pulado', {
      action: { label: 'Desfazer', onClick: () => void restaurarSeries(removidas) },
    })
  }

  async function trocarAcademia(escolhida: string) {
    if (escolhida === academia?.id) return
    const troca = await trocarAcademiaDaSessao(sessao.id, escolhida)
    if (!troca) return
    const nome = academiaDoTreino(await obterPerfil(), escolhida)?.nome
    toast(`Academia: ${nome}`, {
      duration: 5000,
      action: { label: 'Desfazer', onClick: () => void desfazerAcademia(troca) },
    })
  }

  async function trocar(ordem: number, nome: string, naFicha: boolean) {
    const troca = await trocarExercicio(sessao.id, ordem, nome, naFicha)
    toast(`Trocado por ${nome}`, {
      duration: 5000,
      action: { label: 'Desfazer', onClick: () => void desfazerTroca(troca) },
    })
  }

  function dadosDoBloco(b: Bloco) {
    const hist = historico?.[linhaDa(b.chave)]
    const config = configDaChave(perfil, linhaDa(b.chave))
    const { unidade } = unidadeDaCarga(config, b.tempo)
    const fmt = fmtNaUnidade(unidade)
    const formato = formatoDoRegistro(unidade, b.tempo)
    const ultimaNaUnidade = hist
      ? naUnidade(ultimaNoFormato(hist.anteriores, formato), unidade)
      : null
    const ultima = ultimaNaUnidade ? textoUltima(ultimaNaUnidade, fmt) : null
    const sugestao =
      ultimaNaUnidade && b.plano
        ? b.tempo
          ? sugestaoTempo(ultimaNaUnidade, b.plano)
          : sugestaoCarga(ultimaNaUnidade, planoNaUnidade(b.plano, unidade), fmt)
        : null
    const contarPeso =
      !!perfil &&
      !b.tempo &&
      !perfil.unidades?.[b.chave] &&
      !perfil.corpoIgnorados?.includes(b.chave) &&
      usaPesoDoCorpo(b.nome)
    const primeiraVez = hist?.primeiraVez ?? null
    return { config, ultimaNaUnidade, ultima, primeiraVez, sugestao, contarPeso }
  }

  function antesDasSeries(b: Bloco): ReactNode {
    const { ultima, primeiraVez, sugestao: proxima, contarPeso } = dadosDoBloco(b)
    const leve = b.series.some((s) => s.leve)
    const parado = !!b.plano && parados.has(b.chave) && !leve
    const sugestao = leve || primeiraVez ? null : proxima
    return (
      <>
        {contarPeso && (
          <AvisoPeso
            nome={b.nome}
            aoAbrir={() => setRegistrando({ ordem: b.ordem, corpo: true })}
            aoIgnorar={() => void ignorarPesoDoCorpo(b.chave)}
          />
        )}
        {(ultima || primeiraVez || sugestao || parado) && (
          <div className="flex flex-wrap items-center gap-2 px-1 pb-1">
            {(primeiraVez || ultima) && (
              <span className="tabular text-label text-muted-foreground">
                {primeiraVez ?? `Última: ${ultima}`}
              </span>
            )}
            {parado && (
              <button
                type="button"
                onClick={() => setVendoParado(b.ordem)}
                aria-label={`${b.nome} está parado há 4 semanas. Ver opções`}
                className="grid min-h-12 min-w-12 place-items-center"
              >
                <span className="inline-flex items-center gap-1 rounded-full border border-input px-2.5 py-1 text-micro">
                  parado
                  <ChevronRight className="size-3.5" aria-hidden />
                </span>
              </button>
            )}
            {sugestao && (
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-micro',
                  sugestao.tipo === 'subir'
                    ? 'bg-primary/14 text-accent-text'
                    : 'bg-card-2 text-muted-foreground',
                )}
              >
                {sugestao.tipo === 'subir' && <TrendingUp className="size-3.5" aria-hidden />}
                {sugestao.texto}
              </span>
            )}
          </div>
        )}
        {b.plano?.observacao && (
          <p className="px-1 pb-1 text-label text-muted-foreground italic">{b.plano.observacao}</p>
        )}
      </>
    )
  }

  function linhaDaSerie(g: Grupo, b: Bloco, s: Serie, n: number): ReactNode {
    const { config, ultimaNaUnidade } = dadosDoBloco(b)
    const abertaAgora = linhaAberta(g) === s.id
    return (
      <LinhaSerie
        key={s.id}
        serie={s}
        numero={n + 1}
        nome={g.membros.length > 1 ? b.nome : undefined}
        incrementoKg={b.plano?.incrementoKg ?? 2.5}
        config={config}
        aberta={abertaAgora}
        recorde={recordes.has(s.id)}
        bateuMeta={bateramMeta.has(s.id)}
        peloVolume={instante - (peloVolume[s.id] ?? -Infinity) < MS_SELO_VOLUME}
        explosao={explosoes[s.id] ?? 0}
        quedasDaUltimaVez={ultimaNaUnidade?.find((u) => u.ordem === s.ordem)?.quedas}
        aoAlternar={() => setLinhas((l) => ({ ...l, [g.ordem]: abertaAgora ? null : s.id }))}
        aoMudar={(parcial) => void ajustarSerie(s.id, parcial)}
        alvoSeg={b.plano?.tipo === 'tempo' ? alvoDeTempo(b.plano) : undefined}
        aoIniciarTempo={() => iniciarTempo(s)}
        aoMarcada={(feita, segundos) => aoMarcada(g, b, segundos ? { ...s, segundos } : s, feita)}
        aoApagar={() => void apagarSerie(s.id)}
      />
    )
  }

  async function adicionar(g: Grupo) {
    let primeira: string | null = null
    for (const b of g.membros) {
      const nova = await adicionarSerie(sessao.id, b.series[b.series.length - 1])
      primeira ??= nova.id
    }
    setLinhas((l) => ({ ...l, [g.ordem]: primeira }))
  }

  const blocoMenu = blocos.find((b) => b.ordem === menu) ?? null
  const blocoTrocando = blocos.find((b) => b.ordem === trocando) ?? null
  const blocoRegistro = blocos.find((b) => b.ordem === registrando?.ordem) ?? null
  const blocoParado = blocos.find((b) => b.ordem === vendoParado) ?? null
  const paradoAberto = blocoParado && parados.get(blocoParado.chave)
  const blocoObs = blocos.find((b) => b.ordem === observando) ?? null

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-3 pb-32">
      <header className="sticky top-0 z-20 -mx-3 flex items-center gap-1 bg-background/85 px-1 pt-[max(8px,env(safe-area-inset-top))] pb-2 backdrop-blur-md">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Sair do treino"
          onClick={() => setSaindo(true)}
        >
          <ArrowLeft aria-hidden />
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-heading">{sessao.nomeTreino}</h1>
          <p className="tabular text-label text-muted-foreground" aria-label="Tempo de treino">
            {cronometro(instante - new Date(sessao.inicio ?? instante).getTime())} · {feitas}/
            {total} séries
          </p>
        </div>
        <Button size="sm" className="mr-2 px-4" onClick={() => setConcluindo(true)}>
          Concluir
        </Button>
      </header>

      {academia && (
        <div className="flex px-3">
          <BotaoAcademia nome={academia.nome} aoAbrir={folhaAcademia.abrir} />
        </div>
      )}

      {sessao.encurtada && (
        <p className="tabular mx-1 mt-1 inline-flex items-center gap-1.5 rounded-full bg-primary/14 px-3 py-1 text-micro text-accent-text">
          <Timer className="size-3.5" aria-hidden />
          Treino curto · {sessao.encurtada.minutos} min
        </p>
      )}

      <DicaVolume />

      <FolhaAcademias
        aberta={folhaAcademia.aberta}
        aoFechar={folhaAcademia.fechar}
        perfil={perfil}
        atual={academia?.id}
        aoEscolher={(escolhida) => void trocarAcademia(escolhida)}
      />

      <ol className="mt-2 flex flex-col gap-3">
        {grupos.map((g, i) => {
          const b = g.membros[0]
          const junto = g.membros.length > 1
          const aberto = grupoAberto(g)
          const completo = g.feitas === g.total
          return (
            <motion.li
              key={g.ordem}
              layout={reduzido ? false : 'position'}
              initial={reduzido ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...molaSuave, delay: i < 8 ? i * 0.04 : 0 }}
              className={cn(
                'cartao overflow-hidden',
                g.ordem === atual && 'ring-2 ring-primary/30',
              )}
            >
              {junto ? (
                <CabecalhoConjunto
                  membros={g.membros.map((m) => ({
                    ordem: m.ordem,
                    nome: m.nome,
                    detalhe: <DetalheBloco bloco={m} curto={!!sessao.encurtada} />,
                    extra: antesDasSeries(m),
                  }))}
                  rodadas={Math.max(...g.membros.map((m) => m.series.length))}
                  feitas={g.feitas}
                  total={g.total}
                  aberto={aberto}
                  aoAlternar={() => setAbertos((a) => ({ ...a, [g.ordem]: !aberto }))}
                  aoAbrirMenu={setMenu}
                />
              ) : (
                <div className="flex items-start gap-1 p-3 pr-1">
                  <button
                    type="button"
                    className="flex min-h-12 min-w-0 flex-1 flex-col items-start justify-center gap-0.5 text-left"
                    aria-expanded={aberto}
                    onClick={() => setAbertos((a) => ({ ...a, [g.ordem]: !aberto }))}
                  >
                    <span className="line-clamp-2 text-heading">{b.nome}</span>
                    <span className="tabular flex flex-wrap items-center gap-x-2 gap-y-1 text-label text-muted-foreground">
                      <DetalheBloco bloco={b} curto={!!sessao.encurtada} />
                    </span>
                  </button>
                  <span
                    className={cn(
                      'tabular mt-3 inline-flex shrink-0 items-center gap-1 text-label',
                      completo ? 'text-sucesso' : 'text-muted-foreground',
                    )}
                  >
                    {b.feitas}/{b.series.length}
                    {completo && <Check className="size-4" strokeWidth={3} aria-label="completo" />}
                  </span>
                  <motion.span
                    className="mt-3 text-muted-foreground"
                    animate={{ rotate: aberto ? 180 : 0 }}
                    transition={mola}
                    aria-hidden
                  >
                    <ChevronDown className="size-5" />
                  </motion.span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Opções de ${b.nome}`}
                    onClick={() => setMenu(b.ordem)}
                  >
                    <Ellipsis aria-hidden />
                  </Button>
                </div>
              )}
              <AnimatePresence initial={false}>
                {aberto && (
                  <motion.div
                    initial={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    animate={reduzido ? { opacity: 1 } : { height: 'auto', opacity: 1 }}
                    exit={reduzido ? { opacity: 0 } : { height: 0, opacity: 0 }}
                    transition={reduzido ? { duration: 0.15 } : molaSuave}
                    className="overflow-hidden"
                  >
                    <div className="flex flex-col gap-1 px-2 pb-2">
                      {junto ? (
                        <RodadasConjunto
                          passos={ordemDeExecucao(g.membros)}
                          proximaId={proximaDoGrupo(g)?.id ?? null}
                          linha={(p) => linhaDaSerie(g, p.bloco, p.serie, p.indice)}
                        />
                      ) : (
                        <>
                          {antesDasSeries(b)}
                          {b.series.map((s, n) => linhaDaSerie(g, b, s, n))}
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="self-start text-accent-text"
                        onClick={() => void adicionar(g)}
                      >
                        <Plus aria-hidden /> {junto ? 'Rodada' : 'Série'}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.li>
          )
        })}
      </ol>

      {!blocos.length && (
        <Vazio titulo="Nenhum exercício" texto="Adicione um exercício para começar a anotar." />
      )}

      <Button variant="outline" className="mt-4 w-full" onClick={() => setAdicionando(true)}>
        <Plus aria-hidden /> Adicionar exercício
      </Button>

      <CronometroDescanso sessaoId={sessao.id} />
      <FolhaPermissaoDescanso />

      <Folha aberta={menu !== null} aoFechar={() => setMenu(null)} titulo={blocoMenu?.nome ?? ''}>
        <ul className="flex flex-col gap-1 pb-2">
          {blocoMenu && guiaDoExercicio(blocoMenu.nome) && (
            <OpcaoMenu
              icone={<CirclePlay aria-hidden />}
              texto="Como fazer"
              onClick={() => {
                setEnsinando(blocoMenu.nome)
                setMenu(null)
              }}
            />
          )}
          <OpcaoMenu
            icone={<SkipForward aria-hidden />}
            texto="Pular exercício"
            onClick={() => {
              if (menu !== null) void pular(menu)
              setMenu(null)
            }}
          />
          <OpcaoMenu
            icone={<Repeat2 aria-hidden />}
            texto="Trocar exercício"
            onClick={() => {
              setTrocando(menu)
              setMenu(null)
            }}
          />
          <OpcaoMenu
            icone={<Scale aria-hidden />}
            texto="Como registrar"
            onClick={() => {
              if (menu !== null) setRegistrando({ ordem: menu })
              setMenu(null)
            }}
          />
          <OpcaoMenu
            icone={<NotebookPen aria-hidden />}
            texto="Observação"
            onClick={() => {
              setObservando(menu)
              setMenu(null)
            }}
          />
        </ul>
      </Folha>

      {paradoAberto && (
        <SaidasParado
          {...paradoAberto}
          linha={linhaDa(paradoAberto.plano.chave)}
          config={configDaChave(perfil, linhaDa(paradoAberto.plano.chave))}
          hoje={hojeISO()}
          noTreino={{
            aberta: vendoParado !== null,
            aoFechar: () => setVendoParado(null),
            aoTrocar: () => {
              setTrocando(vendoParado)
              setVendoParado(null)
            },
          }}
        />
      )}

      <FolhaComoFazer nome={ensinando} aoFechar={() => setEnsinando(null)} />

      <FolhaTrocar
        aberta={trocando !== null}
        nome={blocoTrocando?.nome ?? ''}
        sessaoId={sessao.id}
        temFicha={!!blocoTrocando?.plano}
        aoFechar={() => setTrocando(null)}
        aoEscolher={(nome, naFicha) => {
          const ordem = trocando
          setTrocando(null)
          if (ordem !== null) void trocar(ordem, nome, naFicha)
        }}
      />

      <FolhaNome
        aberta={adicionando}
        titulo="Adicionar exercício"
        descricao="Entra só neste treino."
        acao="Adicionar"
        comSeries
        aoFechar={() => setAdicionando(false)}
        aoSalvar={async (nome, n) => {
          await adicionarExercicioNaSessao(sessao.id, nome, n)
        }}
      />

      <FolhaRegistro
        aberta={registrando !== null}
        nome={blocoRegistro?.nome ?? ''}
        chave={blocoRegistro?.chave ?? ''}
        tempo={blocoRegistro?.tempo ?? false}
        config={
          registrando?.corpo
            ? {
                unidade: 'corpo',
                kgPorPlaca: null,
                pctCorpo: pctDoCorpo(blocoRegistro?.nome ?? ''),
              }
            : configDaChave(perfil, linhaDa(blocoRegistro?.chave ?? ''))
        }
        aoFechar={() => setRegistrando(null)}
        aoSalvar={async (escolha) => {
          if (!blocoRegistro) return
          await salvarComoRegistrar(linhaDa(blocoRegistro.chave), escolha)
          setVersaoHistorico((v) => v + 1)
        }}
      />

      <FolhaObservacao
        key={observando ?? 'fechada'}
        aberta={observando !== null}
        nome={blocoObs?.nome ?? ''}
        daFicha={blocoObs?.plano?.observacao ?? null}
        notas={sessao.notas}
        aoFechar={() => setObservando(null)}
        aoSalvar={(notas) => atualizarSessao(sessao.id, { notas: notas || null })}
      />

      <FolhaConcluir
        aberta={concluindo}
        aviso={
          total === 0 || feitas < total * 0.5 ? `Você fez ${feitas} de ${total} séries.` : null
        }
        aoFechar={() => setConcluindo(false)}
        aoConcluir={concluir}
        aoCancelar={() => {
          setConcluindo(false)
          setCancelando(true)
        }}
      />

      <Confirmar
        aberto={cancelando}
        aoFechar={() => setCancelando(false)}
        aoConfirmar={() => void cancelar()}
        titulo="Cancelar o treino?"
        descricao="O treino e as séries marcadas serão apagados. Ele não conta no histórico, no XP nem nas moedas. Não dá para desfazer."
        confirmar="Cancelar treino"
        cancelar="Voltar"
        perigo
      />

      <Confirmar
        aberto={trocarCronometro !== null}
        aoFechar={() => setTrocarCronometro(null)}
        aoConfirmar={() => {
          const proxima = trocarCronometro
          void pararQueEstaRodando().then(() => proxima && comecarCronometro(proxima))
        }}
        titulo="Parar a série que está rodando?"
        confirmar="Parar"
      />

      <Confirmar
        aberto={saindo}
        aoFechar={() => setSaindo(false)}
        aoConfirmar={() => navigate('/')}
        titulo="Sair do treino?"
        descricao="Ele continua salvo e você pode voltar depois."
        confirmar="Sair"
        cancelar="Ficar"
      />
    </main>
  )
}

function DetalheBloco({ bloco, curto }: { bloco: Bloco; curto: boolean }) {
  const leve = bloco.series.some((s) => s.leve)
  return (
    <>
      {bloco.trocado && (
        <span className="rounded-full bg-muted px-2 py-0.5 text-micro font-medium">trocado</span>
      )}
      <span>
        {NOMES_GRUPO[bloco.grupo]} · {alvo(bloco, curto || leve)}
      </span>
      {leve && (
        <span className="rounded-full bg-primary/14 px-2 py-0.5 text-micro font-medium text-accent-text">
          semana leve
        </span>
      )}
    </>
  )
}

function AvisoPeso({
  nome,
  aoAbrir,
  aoIgnorar,
}: {
  nome: string
  aoAbrir: () => void
  aoIgnorar: () => void
}) {
  return (
    <div className="mx-1 mb-1 flex items-center rounded-botao bg-primary/14">
      <button
        type="button"
        onClick={aoAbrir}
        className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-botao px-3 text-left text-label text-accent-text outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PersonStanding className="size-5 shrink-0" aria-hidden />
        Contar o meu peso
      </button>
      <button
        type="button"
        onClick={aoIgnorar}
        aria-label={`Não contar o meu peso em ${nome}`}
        className="grid size-12 shrink-0 place-items-center rounded-botao text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
}

function FolhaConcluir(props: {
  aberta: boolean
  aviso: string | null
  aoFechar: () => void
  aoConcluir: (cardioMin: number | null) => Promise<void>
  aoCancelar: () => void
}) {
  const [cardio, setCardio] = useState<number | null>(null)
  const [enviando, setEnviando] = useState(false)
  const opcoes: (number | null)[] = [null, ...OPCOES_CARDIO]

  function setas(e: KeyboardEvent<HTMLDivElement>) {
    const passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!passo) return
    e.preventDefault()
    const i = (opcoes.indexOf(cardio) + passo + opcoes.length) % opcoes.length
    setCardio(opcoes[i])
    e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[i]?.focus()
  }

  return (
    <Folha aberta={props.aberta} aoFechar={props.aoFechar} titulo="Concluir treino">
      <div className="flex flex-col gap-4 pb-2">
        {props.aviso && <p className="text-body text-muted-foreground">{props.aviso}</p>}
        <div className="flex flex-col gap-2">
          <span id="titulo-cardio" className="text-label">
            Fez cardio?
          </span>
          <div
            role="radiogroup"
            aria-labelledby="titulo-cardio"
            onKeyDown={setas}
            className="grid grid-cols-3 gap-2"
          >
            {opcoes.map((min) => (
              <button
                key={min ?? 'nao'}
                type="button"
                role="radio"
                aria-checked={cardio === min}
                tabIndex={cardio === min ? 0 : -1}
                onClick={() => setCardio(min)}
                className={cn(
                  'tabular flex min-h-12 items-center justify-center rounded-campo border text-label transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  cardio === min
                    ? 'border-primary bg-primary/14 font-semibold text-foreground'
                    : 'border-border text-muted-foreground',
                )}
              >
                {min === null ? 'Não' : `${min} min`}
              </button>
            ))}
          </div>
          <p className="tabular text-label text-muted-foreground" aria-live="polite">
            {cardio
              ? `Cardio vale +${moedasCardio(cardio)} moedas.`
              : 'Cardio de 10 min ou mais vale moedas.'}
          </p>
        </div>
        <Button
          disabled={enviando}
          onClick={async () => {
            setEnviando(true)
            await props.aoConcluir(cardio)
          }}
        >
          Concluir
        </Button>
        <Button variant="ghost" onClick={props.aoFechar}>
          Continuar treinando
        </Button>
        <Button variant="ghost" className="text-perigo" onClick={props.aoCancelar}>
          Cancelar treino
        </Button>
      </div>
    </Folha>
  )
}

function FolhaNome(props: {
  aberta: boolean
  titulo: string
  descricao: string
  acao: string
  comSeries?: boolean
  aoFechar: () => void
  aoSalvar: (nome: string, series: number) => Promise<void>
}) {
  const [nome, setNome] = useState('')
  const [series, setSeries] = useState<number | null>(3)
  const valido = nome.trim().length >= 2
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo={props.titulo}
      descricao={props.descricao}
    >
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!valido) return
          await props.aoSalvar(nome.trim(), series ?? 3)
          setNome('')
          setSeries(3)
          props.aoFechar()
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Nome do exercício</span>
          <Input
            value={nome}
            maxLength={60}
            autoComplete="off"
            placeholder="Ex.: Rosca martelo"
            onChange={(e) => setNome(e.target.value)}
            className="h-12 rounded-campo text-body"
          />
        </label>
        {props.comSeries && (
          <Stepper rotulo="Séries" valor={series} aoMudar={setSeries} passo={1} min={1} max={10} />
        )}
        <Button type="submit" disabled={!valido}>
          {props.acao}
        </Button>
      </form>
    </Folha>
  )
}

function FolhaObservacao(props: {
  aberta: boolean
  nome: string
  daFicha: string | null
  notas: string | null
  aoFechar: () => void
  aoSalvar: (notas: string) => Promise<void>
}) {
  const [texto, setTexto] = useState(props.notas ?? '')
  return (
    <Folha
      aberta={props.aberta}
      aoFechar={props.aoFechar}
      titulo="Observação"
      descricao={props.nome}
    >
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={async (e) => {
          e.preventDefault()
          await props.aoSalvar(texto.trim())
          toast.success('Observação salva')
          props.aoFechar()
        }}
      >
        <div className="rounded-campo bg-card-2 p-3">
          <p className="text-micro text-muted-foreground">Da ficha</p>
          <p className="text-body">{props.daFicha ?? 'Sem observação na ficha.'}</p>
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Notas deste treino</span>
          <textarea
            value={texto}
            maxLength={500}
            rows={3}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Como foi? Algo para lembrar na próxima?"
            className="rounded-campo border border-input bg-transparent px-3 py-2.5 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          />
        </label>
        <Button type="submit">Salvar</Button>
      </form>
    </Folha>
  )
}
