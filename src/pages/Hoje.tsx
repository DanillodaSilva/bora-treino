import { CalendarHeart, Check, Dumbbell, FileUp, Moon, Scale, Sparkles, Undo2 } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { molaSuave } from '@/app/movimento'
import { Capi } from '@/components/capi/Capi'
import { FALA_CARINHO, falaAleatoria } from '@/components/capi/falas'
import { BarraXp } from '@/components/shared/BarraXp'
import { CartaoNumero } from '@/components/shared/CartaoNumero'
import { Confirmar } from '@/components/shared/Confirmar'
import { FaixaSemana } from '@/components/shared/FaixaSemana'
import { Folha } from '@/components/shared/Folha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { novoId } from '@/db/banco'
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
  salvarFichaCompleta,
  salvarPesagem,
} from '@/db/repositorios'
import {
  agora,
  dataPorExtenso,
  diaSemana,
  diferencaDias,
  hojeISO,
  inicioSemana,
  NOMES_DIAS,
} from '@/dominio/datas'
import { diasTreinados } from '@/dominio/estatisticas'
import { fmtVolume } from '@/dominio/formatos'
import { calcularMascote, estadoDoXp, recordesDaSessao } from '@/dominio/mascote'
import { duracaoEstimadaMin, treinosDoDia } from '@/dominio/plano'
import { volume } from '@/dominio/progressao'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import type { DataISO, Serie, Sessao, Treino } from '@/tipos'

function saudacao(data: Date): string {
  const h = data.getHours()
  if (h >= 5 && h <= 11) return 'Bom dia'
  if (h >= 12 && h <= 17) return 'Boa tarde'
  return 'Boa noite'
}

function useAgora(intervaloMs = 30000) {
  const [t, setT] = useState(() => agora())
  useEffect(() => {
    const id = setInterval(() => setT(agora()), intervaloMs)
    return () => clearInterval(id)
  }, [intervaloMs])
  return t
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

  const treinos = useMemo(() => ficha?.treinos ?? [], [ficha])
  const sessoes = useMemo(() => historico?.sessoes ?? [], [historico])
  const series = useMemo(() => historico?.series ?? [], [historico])
  const treinados = useMemo(() => diasTreinados(sessoes), [sessoes])

  const mascote = useMemo(
    () =>
      calcularMascote({
        sessoes,
        series,
        diasPorSemana: perfil?.diasPorSemana ?? 3,
        treinos,
        agora: instante,
      }),
    [sessoes, series, perfil?.diasPorSemana, treinos, instante],
  )
  const faixaXp = estadoDoXp(mascote.xp)

  if (perfil === undefined || ficha === undefined || historico === undefined) {
    return <main className="min-h-dvh bg-background" aria-busy="true" />
  }

  const doDia = treinosDoDia(treinos, diaSemana(hoje))
  const treinoHoje = treinos.find((t) => t.id === treinoEscolhido) ?? doDia[0] ?? null
  const emAndamento = sessoes.find((s) => s.status === 'em_andamento') ?? null
  const feitaHoje =
    sessoes
      .filter((s) => s.status === 'concluida' && s.data === hoje)
      .sort((a, b) => (b.fim ?? '').localeCompare(a.fim ?? ''))[0] ?? null
  const pesagemAtrasada = !ultimaPesagem || diferencaDias(hoje, ultimaPesagem.data) > 7

  async function comecar(treino: Treino) {
    if (!ficha) return
    try {
      const sessao = await iniciarSessao(treino, ficha.exercicios[treino.id] ?? [], hoje)
      navigate(`/sessao/${sessao.id}`)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não deu para começar o treino.')
    }
  }

  async function usarExemplo() {
    const { ficha: f, treinos: t, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', hoje)
    await salvarFichaCompleta(f, t, exercicios)
    toast.success('Ficha salva')
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pt-[max(20px,env(safe-area-inset-top))] pb-28">
      <header className="mb-4">
        <h1 className="text-title">
          {saudacao(instante)}
          {perfil?.nome ? `, ${perfil.nome}` : ''}
        </h1>
        <p className="text-label text-muted-foreground">{dataPorExtenso(instante)}</p>
      </header>

      <div className="flex flex-col gap-3">
        <CartaoCapi
          key={mascote.humor}
          nome={perfil?.nomeMascote ?? 'Capi'}
          estagio={mascote.estagio}
          nomeEstagio={mascote.nomeEstagio}
          humor={mascote.humor}
          xpNoEstagio={faixaXp.xpNoEstagio}
          tamanhoEstagio={faixaXp.tamanhoEstagio}
        />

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
                  texto="Importe o PDF do seu treino ou comece com a ficha de exemplo."
                  icone={<FileUp className="size-8" />}
                >
                  <Button onClick={() => navigate('/importar')}>Importar PDF</Button>
                  <Button variant="secondary" onClick={usarExemplo}>
                    Usar exemplo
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
                  temOutros={treinos.length > 1}
                  onComecar={() => comecar(treinoHoje)}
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

        {treinos.length > 0 && (
          <section className="cartao px-2 pt-3 pb-2" aria-labelledby="titulo-semana">
            <h2 id="titulo-semana" className="mb-1 px-2 text-label text-muted-foreground">
              Sua semana
            </h2>
            <FaixaSemana
              inicio={inicioSemana(hoje)}
              hoje={hoje}
              treinados={treinados}
              treinos={treinos}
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

      <FolhaDia
        data={diaAberto}
        hoje={hoje}
        sessoes={sessoes}
        treinos={treinos}
        aoFechar={() => setDiaAberto(null)}
      />

      <FolhaPesagem aberta={pesando} hoje={hoje} aoFechar={() => setPesando(false)} />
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
  estagio: number
  nomeEstagio: string
  humor: Parameters<typeof falaAleatoria>[0]
  xpNoEstagio: number
  tamanhoEstagio: number | null
}) {
  const [fala, setFala] = useState(() => falaAleatoria(props.humor))
  return (
    <section className="cartao overflow-hidden p-4" aria-label={`${props.nome}, sua mascote`}>
      <div className="flex items-center gap-2">
        <Capi
          estagio={props.estagio}
          humor={props.humor}
          tamanho={160}
          nome={props.nome}
          interativa
          className="-my-2 -ml-3 shrink-0"
          onToque={() => setFala((f) => falaAleatoria(props.humor, f))}
          onSegurar={() => setFala(FALA_CARINHO)}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={fala}
              aria-live="polite"
              className="relative rounded-[16px] bg-card-2 px-3 py-2.5 text-body font-semibold before:absolute before:top-1/2 before:-left-1.5 before:size-3 before:-translate-y-1/2 before:rotate-45 before:rounded-[2px] before:bg-card-2"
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
      <BarraXp atual={props.xpNoEstagio} total={props.tamanhoEstagio} className="mt-3" />
    </section>
  )
}

function EstadoTreino(props: {
  treino: Treino
  ficha: FichaCompleta
  temOutros: boolean
  onComecar: () => void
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
      <Button size="lg" onClick={props.onComecar}>
        <Dumbbell aria-hidden /> Começar treino
      </Button>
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

function FolhaDia(props: {
  data: DataISO | null
  hoje: DataISO
  sessoes: Sessao[]
  treinos: Treino[]
  aoFechar: () => void
}) {
  const { data } = props
  const doDia = data ? props.sessoes.filter((s) => s.data === data && s.status === 'concluida') : []
  const planejado = data ? treinosDoDia(props.treinos, diaSemana(data))[0] : null
  return (
    <Folha
      aberta={data !== null}
      aoFechar={props.aoFechar}
      titulo={data ? dataPorExtenso(data) : ''}
    >
      <div className="flex flex-col gap-2 pb-2">
        {doDia.length ? (
          doDia.map((s) => (
            <div key={s.id} className="flex items-center gap-3 rounded-campo bg-card-2 p-3">
              <Check className="size-5 text-sucesso" aria-hidden />
              <span className="min-w-0 flex-1 truncate text-body font-semibold">
                {s.nomeTreino}
              </span>
              <span className="text-label text-muted-foreground">
                {s.tipo === 'checkin' ? 'Check-in' : 'Completo'}
              </span>
            </div>
          ))
        ) : (
          <div className="flex items-center gap-3 rounded-campo bg-card-2 p-3">
            <CalendarHeart className="size-5 text-accent-text" aria-hidden />
            <span className="text-body">
              {planejado
                ? `Planejado: Treino ${planejado.letra} · ${planejado.nome}`
                : 'Dia de descanso'}
            </span>
          </div>
        )}
      </div>
    </Folha>
  )
}

function FolhaPesagem({
  aberta,
  hoje,
  aoFechar,
}: {
  aberta: boolean
  hoje: DataISO
  aoFechar: () => void
}) {
  const [texto, setTexto] = useState('')
  const valor = Number(texto.replace(',', '.'))
  const valido = texto !== '' && valor >= 30 && valor <= 300
  return (
    <Folha aberta={aberta} aoFechar={aoFechar} titulo="Registrar peso" descricao="Pesagem de hoje">
      <form
        className="flex flex-col gap-3 pb-2"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!valido) return
          await salvarPesagem({
            id: novoId(),
            data: hoje,
            pesoKg: Math.round(valor * 10) / 10,
            cinturaCm: null,
            nota: null,
          })
          toast.success('Peso registrado')
          setTexto('')
          aoFechar()
        }}
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-label">Peso (kg)</span>
          <Input
            inputMode="decimal"
            autoComplete="off"
            placeholder="82,4"
            value={texto}
            onChange={(e) => setTexto(e.target.value.replace(/[^\d.,]/g, ''))}
            className="h-12 rounded-campo border-input text-heading"
          />
        </label>
        <Button type="submit" disabled={!valido}>
          Salvar
        </Button>
      </form>
    </Folha>
  )
}
