import {
  BatteryLow,
  Check,
  ChevronRight,
  ClipboardList,
  Dumbbell,
  HeartPulse,
  Moon,
  Scale,
  Sparkles,
  Undo2,
} from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAgora } from '@/lib/useAgora'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { molaSuave } from '@/app/movimento'
import { FolhaAcademias } from '@/components/academias/FolhaAcademias'
import { LinhaAcademia } from '@/components/academias/LinhaAcademia'
import { JuntosHoje } from '@/components/amigos/JuntosHoje'
import { Capi } from '@/components/capi/Capi'
import { Cena, temCenario } from '@/components/capi/cenarios'
import { useMissoes } from '@/app/useMissoes'
import { CartaoMissoes } from '@/components/motivacao/CartaoMissoes'
import { AvisoTemporada } from '@/components/loja/AvisoTemporada'
import { AvisoResumo, AvisoRetrospectiva } from '@/components/resumo/AvisoResumo'
import { ChipSemanas, FolhaSemanas } from '@/components/motivacao/Semanas'
import { semanasSeguidas } from '@/dominio/semanas'
import { DURACAO_ESTREIA_MS, msDesdeEstreia, useEstreiaHumor } from '@/components/capi/estreia'
import { FALA_CARINHO, FALA_VOLTOU, falaAleatoria } from '@/components/capi/falas'
import { CartaoEncaixe } from '@/components/encaixe/CartaoEncaixe'
import { FormSoCardio } from '@/components/sessao/FormSoCardio'
import { FolhaPressa } from '@/components/hoje/FolhaPressa'
import { BarraXp } from '@/components/shared/BarraXp'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { Confirmar } from '@/components/shared/Confirmar'
import { FaixaSemana } from '@/components/shared/FaixaSemana'
import { Folha } from '@/components/shared/Folha'
import { FolhaDia } from '@/components/shared/FolhaDia'
import { FolhaPesagem } from '@/components/shared/FolhaPesagem'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { escolherAcademia } from '@/db/academias'
import {
  useFichaAtiva,
  useHistorico,
  usePerfil,
  useUltimaPesagem,
  type FichaCompleta,
} from '@/db/consultas'
import {
  desfazerSessao,
  iniciarSessao,
  registrarCheckin,
  type TreinoCurto,
} from '@/db/repositorios'
import {
  dataPorExtenso,
  diferencaDias,
  hojeISO,
  inicioSemana,
  NOMES_DIAS,
  somarDias,
} from '@/dominio/datas'
import { academiaDeAgora } from '@/dominio/academias'
import { soCardio } from '@/dominio/cardio'
import { gruposPrincipais, treinoPerdido } from '@/dominio/encaixe'
import { diasTreinados } from '@/dominio/estatisticas'
import { fmtVolume } from '@/dominio/formatos'
import { visualValido } from '@/dominio/loja'
import { avisoDeCansaco, recuperacaoDosMusculos } from '@/dominio/recuperacao'
import { calcularMascote, estadoDoXp, recordesDaSessao } from '@/dominio/mascote'
import { metaDeSeries, seriesPorGrupo } from '@/dominio/musculos'
import { duracaoEstimadaMin, agendaDaData } from '@/dominio/plano'
import { jaCabe, OPCOES_PRESSA } from '@/dominio/pressa'
import { volume } from '@/dominio/progressao'
import { cn } from '@/lib/utils'
import { useFolhaAcademia } from '@/store/academia'
import type { DataISO, ItensEquipados, Serie, Sessao, Treino } from '@/tipos'

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome
}

function saudacao(data: Date): string {
  const h = data.getHours()
  if (h >= 5 && h <= 11) return 'Bom dia'
  if (h >= 12 && h <= 17) return 'Boa tarde'
  return 'Boa noite'
}

function minutosEntre(inicio: string | null, fim: Date | string | null): number {
  if (!inicio || !fim) return 0
  const f = typeof fim === 'string' ? new Date(fim) : fim
  return Math.max(0, Math.round((f.getTime() - new Date(inicio).getTime()) / 60000))
}

export default function Hoje() {
  const perfil = usePerfil()
  const ficha = useFichaAtiva()
  const historico = useHistorico()
  const ultimaPesagem = useUltimaPesagem()
  const instante = useAgora()
  const hoje = hojeISO(instante)
  const navigate = useNavigate()

  const [treinoEscolhido, setTreinoEscolhido] = useState<string | null>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  const [diaAberto, setDiaAberto] = useState<DataISO | null>(null)
  const [pesando, setPesando] = useState(false)
  const [comPressa, setComPressa] = useState(false)
  const [comCardio, setComCardio] = useState(false)
  const folhaAcademia = useFolhaAcademia()

  const treinos = useMemo(() => ficha?.treinos ?? [], [ficha])
  const sessoes = useMemo(() => historico?.sessoes ?? [], [historico])
  const series = useMemo(() => historico?.series ?? [], [historico])
  const trocas = perfil?.trocasDeDia
  const treinados = useMemo(() => diasTreinados(sessoes), [sessoes])

  const missoes = useMissoes()
  const mascote = useMemo(
    () =>
      calcularMascote({
        sessoes,
        series,
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        treinos,
        trocas,
        agora: instante,
        missoes: missoes?.recompensas,
      }),
    [sessoes, series, perfil?.diasPorSemana, treinos, instante, missoes, trocas],
  )
  const faixaXp = estadoDoXp(mascote.xp)
  const seguidas = useMemo(
    () => semanasSeguidas(sessoes, perfil?.diasPorSemana ?? 3, hoje),
    [sessoes, perfil?.diasPorSemana, hoje],
  )
  const recuperacao = useMemo(
    () => recuperacaoDosMusculos(series, sessoes, instante),
    [series, sessoes, instante],
  )
  const [vendoSemanas, setVendoSemanas] = useState(false)
  const perdido = useMemo(
    () =>
      ficha &&
      treinoPerdido({
        treinos: ficha.treinos,
        exercicios: ficha.exercicios,
        sessoes,
        trocas,
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        hoje,
        desde: hojeISO(new Date(ficha.ficha.criadaEm)),
      }),
    [ficha, sessoes, trocas, perfil?.diasPorSemana, hoje],
  )

  if (perfil === undefined || ficha === undefined || historico === undefined) {
    return <main className="min-h-dvh bg-background" aria-busy="true" />
  }

  const academia = academiaDeAgora(perfil, sessoes)
  const doDia = agendaDaData(treinos, trocas, hoje)
  const treinoHoje = treinos.find((t) => t.id === treinoEscolhido) ?? doDia[0] ?? null
  const emAndamento = sessoes.find((s) => s.status === 'em_andamento') ?? null
  const feitaHoje =
    sessoes
      .filter((s) => s.status === 'concluida' && s.data === hoje && !soCardio(s))
      .sort((a, b) => (b.fim ?? '').localeCompare(a.fim ?? ''))[0] ?? null
  const pesagemAtrasada = !ultimaPesagem || diferencaDias(hoje, ultimaPesagem.data) > 7

  async function comecar(treino: Treino, curto?: TreinoCurto) {
    if (!ficha) return
    try {
      const sessao = await iniciarSessao(treino, ficha.exercicios[treino.id] ?? [], hoje, curto)
      navigate(`/sessao/${sessao.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu para começar o treino.')
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <header className="mb-4">
        <h1 className="text-title break-words">
          {saudacao(instante)}
          {perfil?.nome ? `, ${primeiroNome(perfil.nome)}` : ''}
        </h1>
        <p className="mt-0.5 text-label text-muted-foreground">{dataPorExtenso(instante)}</p>
      </header>

      <div className="flex flex-col gap-3">
        {perfil && <AvisoRetrospectiva perfil={perfil} sessoes={sessoes} hoje={hoje} />}
        {perfil && <AvisoResumo perfil={perfil} sessoes={sessoes} hoje={hoje} />}
        {perfil && <AvisoTemporada hoje={hoje} />}
        <CartaoCapi
          key={mascote.humor}
          nome={perfil?.nomeMascote ?? 'Capi'}
          itens={visualValido(perfil?.visual, perfil?.compras)}
          estagio={mascote.estagio}
          nomeEstagio={mascote.nomeEstagio}
          humor={mascote.humor}
          xpNoEstagio={faixaXp.xpNoEstagio}
          tamanhoEstagio={faixaXp.tamanhoEstagio}
          chip={<ChipSemanas dados={seguidas} onAbrir={() => setVendoSemanas(true)} />}
        />

        {perdido && (
          <CartaoEncaixe
            perdido={perdido}
            hoje={hoje}
            aoEncaixar={() => setTreinoEscolhido(null)}
          />
        )}

        <JuntosHoje />

        <section className="cartao p-4" aria-labelledby="titulo-treino">
          <h2 id="titulo-treino" className="sr-only">
            Treino de hoje
          </h2>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={
                !treinos.length
                  ? 'sem'
                  : emAndamento
                    ? 'andamento'
                    : feitaHoje
                      ? 'feito'
                      : treinoHoje
                        ? 'treino'
                        : 'descanso'
              }
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {!treinos.length ? (
                <Vazio
                  titulo="Você ainda não tem ficha"
                  texto="Escolha uma ficha pronta ou monte a sua."
                  icone={<ClipboardList className="size-8" />}
                >
                  <Button onClick={() => navigate('/fichas-prontas')}>Escolher ficha pronta</Button>
                  <Button variant="secondary" onClick={() => navigate('/importar')}>
                    Importar PDF
                  </Button>
                  <Button variant="secondary" onClick={() => navigate('/ficha/editar')}>
                    Montar na mão
                  </Button>
                </Vazio>
              ) : emAndamento ? (
                <EstadoAndamento
                  sessao={emAndamento}
                  agora={instante}
                  onContinuar={() => navigate(`/sessao/${emAndamento.id}`)}
                />
              ) : feitaHoje ? (
                <EstadoFeito
                  sessao={feitaHoje}
                  sessoes={sessoes}
                  series={series}
                  podeDesfazer={feitaHoje.data === hoje}
                  onResumo={() => navigate(`/sessao/${feitaHoje.id}/resumo`)}
                />
              ) : treinoHoje ? (
                <EstadoTreino
                  treino={treinoHoje}
                  ficha={ficha!}
                  academia={academia?.nome ?? null}
                  aviso={avisoDeCansaco(
                    gruposPrincipais(ficha?.exercicios[treinoHoje.id] ?? []),
                    recuperacao,
                    hoje,
                  )}
                  onAviso={() => navigate('/progresso?aba=musculos&ver=descanso')}
                  temOutros={treinos.length > 1}
                  onComecar={() => comecar(treinoHoje)}
                  onPressa={() => setComPressa(true)}
                  onCheckin={async () => {
                    await registrarCheckin(hoje, treinoHoje)
                    toast.success('Treino de hoje marcado')
                  }}
                  onTrocar={() => setEscolhendo(true)}
                />
              ) : (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-botao bg-card-2 text-accent-text">
                      <Moon className="size-6" aria-hidden />
                    </span>
                    <div>
                      <p className="text-heading">Hoje é descanso</p>
                      <p className="text-body text-muted-foreground">
                        Recuperar também faz parte do treino.
                      </p>
                    </div>
                  </div>
                  <Button variant="secondary" onClick={() => setEscolhendo(true)}>
                    Treinar mesmo assim
                  </Button>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        {!emAndamento && (
          <Button variant="ghost" className="text-accent-text" onClick={() => setComCardio(true)}>
            <HeartPulse aria-hidden /> Registrar só cardio
          </Button>
        )}

        {missoes && <CartaoMissoes semana={missoes.semana} hoje={hoje} />}

        {treinos.length > 0 && (
          <section className="cartao px-2 pt-3 pb-2" aria-labelledby="titulo-semana">
            <h2 id="titulo-semana" className="mb-1 px-2 text-label text-muted-foreground">
              Sua semana
            </h2>
            <FaixaSemana
              inicio={inicioSemana(hoje)}
              hoje={hoje}
              desde={perfil ? hojeISO(new Date(perfil.criadoEm)) : undefined}
              treinados={treinados}
              treinos={treinos}
              trocas={trocas}
              aoSelecionar={setDiaAberto}
            />
          </section>
        )}

        {pesagemAtrasada && (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            transition={molaSuave}
            onClick={() => setPesando(true)}
            className="cartao flex items-center gap-3 p-4 text-left"
          >
            <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-card-2 text-accent-text">
              <Scale className="size-6" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-heading">Registrar peso</span>
              <span className="block text-body text-muted-foreground">
                {ultimaPesagem
                  ? `Última pesagem há ${diferencaDias(hoje, ultimaPesagem.data)} dias`
                  : 'Comece a acompanhar seu peso'}
              </span>
            </span>
          </motion.button>
        )}
      </div>

      <Folha aberta={escolhendo} aoFechar={() => setEscolhendo(false)} titulo="Escolher treino">
        <ul className="flex flex-col gap-2 pb-2">
          {treinos.map((t) => (
            <li key={t.id}>
              <button
                type="button"
                className="flex min-h-14 w-full items-center gap-3 rounded-campo bg-card-2 px-3 py-2 text-left"
                onClick={() => {
                  setTreinoEscolhido(t.id)
                  setEscolhendo(false)
                }}
              >
                <LetraTreino letra={t.letra} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-heading">{t.nome}</span>
                  <span className="block text-label text-muted-foreground">
                    {(ficha?.exercicios[t.id] ?? []).length} exercícios ·{' '}
                    {t.dias.map((d) => NOMES_DIAS[d].curto).join(', ') || 'sem dia'}
                  </span>
                </span>
                {t.id === treinoHoje?.id && (
                  <Check className="size-5 text-accent-text" aria-label="Escolhido" />
                )}
              </button>
            </li>
          ))}
        </ul>
      </Folha>

      <FolhaAcademias
        aberta={folhaAcademia.aberta}
        aoFechar={folhaAcademia.fechar}
        perfil={perfil}
        atual={academia?.id}
        aoEscolher={(id) => void escolherAcademia(id)}
      />

      <FolhaDia
        data={diaAberto}
        hoje={hoje}
        sessoes={sessoes}
        series={series}
        treinos={treinos}
        exercicios={ficha?.exercicios ?? {}}
        trocas={trocas}
        perfil={perfil}
        aoFechar={() => setDiaAberto(null)}
      />

      <FolhaPressa
        aberta={comPressa}
        exercicios={ficha?.exercicios[treinoHoje?.id ?? ''] ?? []}
        seriesDaSemana={seriesPorGrupo(
          series,
          sessoes,
          inicioSemana(hoje),
          somarDias(inicioSemana(hoje), 6),
        )}
        meta={metaDeSeries(perfil ?? { experiencia: 'iniciante' })}
        aoFechar={() => setComPressa(false)}
        aoComecar={async (curto) => {
          if (treinoHoje) await comecar(treinoHoje, curto)
        }}
      />

      <Folha aberta={comCardio} aoFechar={() => setComCardio(false)} titulo="Registrar só cardio">
        <FormSoCardio data={hoje} aoSalvar={() => setComCardio(false)} />
      </Folha>
      <FolhaPesagem aberta={pesando} hoje={hoje} aoFechar={() => setPesando(false)} />
      <FolhaSemanas
        aberta={vendoSemanas}
        aoFechar={() => setVendoSemanas(false)}
        dados={seguidas}
        meta={perfil?.diasPorSemana ?? 3}
      />
    </main>
  )
}

function LetraTreino({ letra }: { letra: string }) {
  return (
    <span className="grid size-12 shrink-0 place-items-center rounded-botao bg-primary/12 text-title text-accent-text">
      {letra}
    </span>
  )
}

function CartaoCapi(props: {
  nome: string
  itens: ItensEquipados
  estagio: number
  nomeEstagio: string
  humor: Parameters<typeof falaAleatoria>[0]
  xpNoEstagio: number
  tamanhoEstagio: number | null
  chip: ReactNode
}) {
  const estreia = useEstreiaHumor(props.humor)
  const [fala, setFala] = useState(() =>
    estreia && props.humor === 'voltou' ? FALA_VOLTOU : falaAleatoria(props.humor),
  )
  useEffect(() => {
    if (fala !== FALA_VOLTOU) return
    const resta = DURACAO_ESTREIA_MS - (msDesdeEstreia(props.humor) ?? DURACAO_ESTREIA_MS)
    const t = setTimeout(() => setFala(falaAleatoria(props.humor)), Math.max(0, resta))
    return () => clearTimeout(t)
  }, [fala, props.humor])
  const { cenario } = props.itens
  const comCenario = temCenario(cenario)
  const capi = (
    <Capi
      estagio={props.estagio}
      humor={props.humor}
      tamanho={comCenario ? 168 : 160}
      nome={props.nome}
      itens={props.itens}
      interativa
      estreia={estreia}
      className={comCenario ? 'relative' : '-my-2 -ml-3 shrink-0'}
      onToque={() => setFala((f) => falaAleatoria(props.humor, f))}
      onSegurar={() => setFala(FALA_CARINHO)}
    />
  )
  return (
    <section className="cartao overflow-hidden p-4" aria-label={`${props.nome}, sua mascote`}>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {temCenario(cenario) ? (
          <Cena id={cenario} className="-mx-4 -mt-4 h-[200px] w-[calc(100%+32px)]">
            {capi}
          </Cena>
        ) : (
          capi
        )}
        <div className="flex min-w-32 flex-1 basis-32 flex-col gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={fala}
              aria-live="polite"
              className={cn(
                'relative rounded-[16px] bg-card-2 px-3 py-2.5 text-body font-semibold before:absolute before:size-3 before:rotate-45 before:rounded-[2px] before:bg-card-2',
                comCenario
                  ? 'text-center before:-top-1.5 before:left-1/2 before:-translate-x-1/2'
                  : 'before:top-1/2 before:-left-1.5 before:-translate-y-1/2',
              )}
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16 }}
            >
              {fala}
            </motion.p>
          </AnimatePresence>
          <div>
            <p className="truncate text-heading">
              {props.nome} <span className="text-muted-foreground">·</span>{' '}
              <span className="text-accent-text">{props.nomeEstagio}</span>
            </p>
            <p className="text-micro text-muted-foreground">Nível {props.estagio}</p>
          </div>
        </div>
      </div>
      <div className="mt-2 flex">{props.chip}</div>
      <BarraXp atual={props.xpNoEstagio} total={props.tamanhoEstagio} className="mt-3" />
    </section>
  )
}

function EstadoTreino(props: {
  treino: Treino
  ficha: FichaCompleta
  academia: string | null
  aviso: string | null
  temOutros: boolean
  onAviso: () => void
  onComecar: () => void
  onPressa: () => void
  onCheckin: () => Promise<void>
  onTrocar: () => void
}) {
  const [confirmando, setConfirmando] = useState(false)
  const exercicios = props.ficha.exercicios[props.treino.id] ?? []
  return (
    <div className="flex flex-col gap-3">
      <p className="text-label text-muted-foreground">Treino de hoje</p>
      <div className="flex items-center gap-3">
        <LetraTreino letra={props.treino.letra} />
        <div className="min-w-0">
          <p className="line-clamp-2 text-heading">{props.treino.nome}</p>
          <p className="tabular text-body text-muted-foreground">
            {exercicios.length} exercícios · ~{duracaoEstimadaMin(exercicios)} min
          </p>
        </div>
      </div>
      <LinhaAcademia nome={props.academia} />
      {props.aviso && (
        <button
          type="button"
          onClick={props.onAviso}
          className="-my-1 flex min-h-12 items-center gap-2 rounded-campo text-left text-label text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <BatteryLow className="size-5 shrink-0 text-aviso" aria-hidden />
          <span className="min-w-0 flex-1">{props.aviso}</span>
          <ChevronRight className="size-4 shrink-0" aria-hidden />
        </button>
      )}
      <Button size="lg" onClick={props.onComecar}>
        <Dumbbell aria-hidden /> Começar treino
      </Button>
      {!jaCabe(exercicios, OPCOES_PRESSA[0]) && (
        <Button variant="ghost" className="text-accent-text" onClick={props.onPressa}>
          Tô com pressa
        </Button>
      )}
      <Button variant="secondary" onClick={() => setConfirmando(true)}>
        <Check aria-hidden /> Treinei hoje
      </Button>
      {props.temOutros && (
        <Button variant="link" size="sm" className="self-center" onClick={props.onTrocar}>
          Trocar treino
        </Button>
      )}
      <Confirmar
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        aoConfirmar={() => void props.onCheckin()}
        titulo="Marcar o treino de hoje como feito, sem anotar cargas?"
        confirmar="Marcar como feito"
      />
    </div>
  )
}

function EstadoAndamento({
  sessao,
  agora: instante,
  onContinuar,
}: {
  sessao: Sessao
  agora: Date
  onContinuar: () => void
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-label text-muted-foreground">Treino em andamento</p>
      <div className="flex items-center gap-3">
        <span className="relative grid size-12 place-items-center rounded-botao bg-primary/12 text-accent-text">
          <Dumbbell className="size-6" aria-hidden />
          <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-primary ring-2 ring-card" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-heading">{sessao.nomeTreino}</p>
          <p className="tabular text-body text-muted-foreground">
            Começou há {minutosEntre(sessao.inicio, instante)} min
          </p>
        </div>
      </div>
      <Button size="lg" onClick={onContinuar}>
        Continuar treino
      </Button>
    </div>
  )
}

function EstadoFeito(props: {
  sessao: Sessao
  sessoes: Sessao[]
  series: Serie[]
  podeDesfazer: boolean
  onResumo: () => void
}) {
  const [confirmando, setConfirmando] = useState(false)
  const daSessao = props.series.filter((s) => s.sessaoId === props.sessao.id)
  const feitas = daSessao.filter((s) => s.feita)
  const vol = volume(daSessao).volumeKg
  const recordes = recordesDaSessao(props.sessao.id, props.sessoes, props.series).length
  const checkin = props.sessao.tipo === 'checkin'
  return (
    <div className="-m-4 flex flex-col gap-3 rounded-card bg-sucesso/10 p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-12 place-items-center rounded-full bg-sucesso text-card">
          <Check className="size-7" strokeWidth={3} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-heading text-sucesso">Treino feito</p>
          <p className="truncate text-body text-muted-foreground">{props.sessao.nomeTreino}</p>
        </div>
      </div>
      {checkin ? (
        <p className="text-body text-muted-foreground">Marcado como feito, sem cargas anotadas.</p>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <CartaoNumero
            rotulo="Duração"
            valor={minutosEntre(props.sessao.inicio, props.sessao.fim)}
            unidade="min"
          />
          <CartaoNumero rotulo="Séries feitas" valor={`${feitas.length}/${daSessao.length}`} />
          <CartaoNumero rotulo="Volume" valor={fmtVolume(vol)} />
          <CartaoNumero
            rotulo="Recordes"
            valor={
              <span className="inline-flex items-center gap-1">
                {recordes > 0 && <Sparkles className="size-4" aria-hidden />}
                {recordes}
              </span>
            }
            destaque={recordes > 0 ? 'recorde' : undefined}
          />
        </div>
      )}
      <div className="flex gap-2">
        {!checkin && (
          <Button variant="secondary" className="flex-1 bg-card" onClick={props.onResumo}>
            Ver resumo
          </Button>
        )}
        {props.podeDesfazer && (
          <Button variant="ghost" className="flex-1" onClick={() => setConfirmando(true)}>
            <Undo2 aria-hidden /> Desfazer
          </Button>
        )}
      </div>
      <Confirmar
        aberto={confirmando}
        aoFechar={() => setConfirmando(false)}
        aoConfirmar={() =>
          void desfazerSessao(props.sessao.id).then(() => toast('Treino desfeito'))
        }
        titulo="Desfazer o treino de hoje?"
        descricao="O treino e as séries anotadas serão apagados."
        confirmar="Desfazer"
        perigo
      />
    </div>
  )
}
