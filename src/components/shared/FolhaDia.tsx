import {
  CalendarCheck,
  CalendarClock,
  CalendarHeart,
  Check,
  ChevronRight,
  ClipboardPen,
  HeartPulse,
  Play,
  Undo2,
} from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { mudarDeDia } from '@/components/encaixe/acoes'
import { ListaDias } from '@/components/encaixe/ListaDias'
import { FormSoCardio } from '@/components/sessao/FormSoCardio'
import { Button } from '@/components/ui/button'
import { registrarCheckin } from '@/db/repositorios'
import { academiaDoTreino } from '@/dominio/academias'
import { soCardio, textosDoCardio } from '@/dominio/cardio'
import { caminhoDoEsquecido, DIAS_RETROATIVOS, podeLancar } from '@/dominio/correcao'
import { dataPorExtenso, diferencaDias, inicioSemana, nomeDoDia } from '@/dominio/datas'
import { diasLivres } from '@/dominio/encaixe'
import { minutosDoTreino } from '@/dominio/estatisticas'
import { fmtVolume } from '@/dominio/formatos'
import { criarAgenda, treinosQueSairam } from '@/dominio/plano'
import { volume } from '@/dominio/progressao'
import { vibrar } from '@/nativo/vibrar'
import type {
  DataISO,
  ExercicioPlano,
  Id,
  Perfil,
  Serie,
  Sessao,
  Treino,
  TrocaDeDia,
} from '@/tipos'
import { Folha } from './Folha'
import { OpcaoRadio } from './OpcaoRadio'

interface Props {
  data: DataISO | null
  hoje: DataISO
  sessoes: Sessao[]
  series: Serie[]
  treinos: Treino[]
  exercicios: Record<Id, ExercicioPlano[]>
  trocas?: TrocaDeDia[]
  perfil?: Perfil | null
  aoFechar: () => void
}

function resumo(s: Sessao, series: Serie[]): string {
  if (s.tipo === 'checkin') return 'Check-in'
  const feitas = series.filter((x) => x.sessaoId === s.id && x.feita)
  const partes = [`${feitas.length} ${feitas.length === 1 ? 'série' : 'séries'}`]
  const { volumeKg } = volume(feitas)
  if (volumeKg > 0) partes.push(fmtVolume(volumeKg))
  const min = minutosDoTreino(s)
  if (min) partes.push(`${min} min`)
  return partes.join(' · ')
}

export function FolhaDia({
  data,
  hoje,
  sessoes,
  series,
  treinos,
  exercicios,
  trocas,
  perfil,
  aoFechar,
}: Props) {
  const navigate = useNavigate()
  const [marcando, setMarcando] = useState(false)
  const [mudando, setMudando] = useState<DataISO | null>(null)
  const [escolhendo, setEscolhendo] = useState<DataISO | null>(null)
  const [comCardio, setComCardio] = useState<DataISO | null>(null)
  const doDia = data ? sessoes.filter((s) => s.data === data) : []
  const concluidas = doDia.filter((s) => s.status === 'concluida')
  const treinou = concluidas.some((s) => !soCardio(s))
  const andamento = doDia.find((s) => s.status === 'em_andamento')
  const { treino: planejado = null, troca = null } =
    (data && criarAgenda(treinos, trocas)(data)[0]) || {}
  const sairam = data ? treinosQueSairam(treinos, trocas, data) : []
  const podeMudar =
    data !== null &&
    data >= hoje &&
    inicioSemana(data) === inicioSemana(hoje) &&
    !treinou &&
    !andamento
  const atras = data ? diferencaDias(hoje, data) : 0
  const podeMarcar = data !== null && podeLancar(data, hoje) && !treinou && !andamento

  const academiaDe = (s: Sessao) =>
    s.tipo === 'checkin' ? undefined : academiaDoTreino(perfil, s.academiaId)?.nome

  function fechar() {
    setMudando(null)
    setEscolhendo(null)
    setComCardio(null)
    aoFechar()
  }

  function mudar(para: DataISO) {
    if (!data || !planejado) return
    void mudarDeDia({ treino: planejado, de: troca?.de ?? data, anterior: data, para, hoje })
    fechar()
  }

  async function marcar() {
    if (!data) return
    setMarcando(true)
    await registrarCheckin(data, planejado)
    vibrar.sucesso()
    toast.success(atras === 0 ? 'Treino de hoje marcado' : 'Dia marcado como treinado')
    setMarcando(false)
    fechar()
  }

  return (
    <Folha aberta={data !== null} aoFechar={fechar} titulo={data ? dataPorExtenso(data) : ''}>
      <div className="flex flex-col gap-2 pb-2">
        {concluidas.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              aoFechar()
              navigate(`/sessao/${s.id}/resumo`)
            }}
            className="flex min-h-16 items-center gap-3 rounded-campo bg-card-2 p-3 text-left"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-dia-feito text-primary-foreground">
              <Check className="size-4" strokeWidth={3} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-body font-semibold">{s.nomeTreino}</span>
              {!soCardio(s) && (
                <span className="tabular block truncate text-label text-muted-foreground">
                  {resumo(s, series)}
                </span>
              )}
              {textosDoCardio(s).map((texto, i) => (
                <span key={i} className="tabular block text-label text-muted-foreground">
                  {texto}
                </span>
              ))}
              {academiaDe(s) && (
                <span className="block truncate text-label text-muted-foreground">
                  {academiaDe(s)}
                </span>
              )}
            </span>
            <span className="flex shrink-0 items-center text-label text-accent-text">
              Ver detalhes <ChevronRight className="size-4" aria-hidden />
            </span>
          </button>
        ))}

        {andamento && (
          <Button
            variant="secondary"
            onClick={() => {
              aoFechar()
              navigate(`/sessao/${andamento.id}`)
            }}
          >
            <Play aria-hidden /> Continuar {andamento.nomeTreino}
          </Button>
        )}

        {!treinou && (
          <div className="flex items-center gap-3 rounded-campo bg-card-2 p-3">
            <CalendarHeart className="size-5 shrink-0 text-accent-text" aria-hidden />
            <span className="min-w-0 text-body">
              {planejado
                ? `Planejado: Treino ${planejado.letra} · ${planejado.nome}`
                : 'Dia de descanso'}
              {troca && (
                <span className="block text-label text-muted-foreground">
                  Veio de {nomeDoDia(troca.de)}
                </span>
              )}
            </span>
          </div>
        )}

        {sairam.map(({ treino, para }) => (
          <p key={treino.id} className="px-1 text-label text-muted-foreground">
            {treino.nome} passou para {nomeDoDia(para)}
          </p>
        ))}

        {podeMarcar && atras === 0 && (
          <Button onClick={() => void marcar()} disabled={marcando}>
            <CalendarCheck aria-hidden /> Marcar como treinado
          </Button>
        )}

        {podeMarcar &&
          atras > 0 &&
          (comCardio === data ? (
            <FormSoCardio data={data} aoSalvar={fechar} />
          ) : escolhendo === data ? (
            <EscolherTreino
              treinos={treinos}
              planejado={planejado}
              aoEscolher={(treinoId) => {
                fechar()
                navigate(caminhoDoEsquecido(data, treinoId))
              }}
            />
          ) : (
            <>
              <Button onClick={() => setEscolhendo(data)}>
                <ClipboardPen aria-hidden /> Registrar treino
              </Button>
              <Button variant="secondary" onClick={() => void marcar()} disabled={marcando}>
                <CalendarCheck aria-hidden /> Só marcar presença
              </Button>
              <Button variant="ghost" onClick={() => setComCardio(data)}>
                <HeartPulse aria-hidden /> Registrar só cardio
              </Button>
            </>
          ))}

        {podeMudar &&
          planejado &&
          (mudando === data ? (
            <div className="flex flex-col gap-2">
              <h3 className="px-1 pt-1 text-label text-muted-foreground">
                Mudar {planejado.nome} para
              </h3>
              <ListaDias
                dias={diasLivres(
                  { treinos, exercicios, sessoes, trocas, hoje },
                  planejado.id,
                  data,
                )}
                hoje={hoje}
                aoEscolher={mudar}
              />
            </div>
          ) : (
            <Button variant="secondary" onClick={() => setMudando(data)}>
              <CalendarClock aria-hidden /> Mudar de dia
            </Button>
          ))}

        {podeMudar && troca && (
          <Button variant="secondary" onClick={() => mudar(troca.de)}>
            <Undo2 aria-hidden /> Voltar para {nomeDoDia(troca.de)}
          </Button>
        )}

        {data && !treinou && atras > DIAS_RETROATIVOS && (
          <p className="px-1 text-label text-muted-foreground">
            Dias com mais de {DIAS_RETROATIVOS} dias ficam só para leitura.
          </p>
        )}
      </div>
    </Folha>
  )
}

function EscolherTreino({
  treinos,
  planejado,
  aoEscolher,
}: {
  treinos: Treino[]
  planejado: Treino | null
  aoEscolher: (treinoId: Id | null) => void
}) {
  const [escolhido, setEscolhido] = useState<Id | null>(planejado?.id ?? treinos[0]?.id ?? null)
  const opcoes: { id: Id | null; nome: string }[] = [
    ...treinos.map((t) => ({ id: t.id, nome: `Treino ${t.letra} · ${t.nome}` })),
    { id: null, nome: 'Treino livre' },
  ]
  return (
    <div className="flex flex-col gap-2">
      <h3 id="titulo-qual-treino" className="px-1 pt-1 text-label text-muted-foreground">
        Qual treino você fez?
      </h3>
      <div role="radiogroup" aria-labelledby="titulo-qual-treino" className="flex flex-col gap-2">
        {opcoes.map((o) => (
          <OpcaoRadio
            key={o.id ?? 'livre'}
            ativo={o.id === escolhido}
            onClick={() => setEscolhido(o.id)}
            className="flex min-h-14 items-center gap-3 bg-card-2 px-4 py-2"
          >
            <span className="min-w-0 flex-1 text-body font-semibold break-words">{o.nome}</span>
            {o.id === escolhido && (
              <Check className="size-5 shrink-0 text-accent-text" strokeWidth={3} aria-hidden />
            )}
          </OpcaoRadio>
        ))}
      </div>
      <Button onClick={() => aoEscolher(escolhido)}>Continuar</Button>
    </div>
  )
}
