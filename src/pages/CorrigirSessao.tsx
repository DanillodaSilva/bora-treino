import { CheckCheck, Ellipsis, Plus, Repeat2, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { FolhaAcademias } from '@/components/academias/FolhaAcademias'
import { BotaoAcademia } from '@/components/academias/LinhaAcademia'
import { CamposCardio } from '@/components/sessao/CamposCardio'
import { FolhaNome } from '@/components/sessao/FolhaNome'
import { FolhaTrocar } from '@/components/sessao/FolhaTrocar'
import { SeletorSensacao } from '@/components/sessao/SeletorSensacao'
import { Confirmar } from '@/components/shared/Confirmar'
import { Folha } from '@/components/shared/Folha'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { OpcaoMenu } from '@/components/shared/OpcaoMenu'
import { Stepper } from '@/components/shared/Stepper'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { usePerfil } from '@/db/consultas'
import {
  abrirCorrecao,
  apagarTreino,
  prepararEsquecido,
  restaurarTreino,
  salvarCorrecao,
  seriesPreparadas,
  temOutroTreino,
} from '@/db/correcao'
import { serieSeguinte, seriesDoExercicio, seriesTrocadas } from '@/db/repositorios'
import { academiaDoTreino, academiasVisiveis } from '@/dominio/academias'
import { comCardios } from '@/dominio/cardio'
import {
  blocosDoRascunho,
  dataMaisAntiga,
  dataVale,
  DIAS_RETROATIVOS,
  DURACAO_MAX,
  horarioVale,
  mudarSerie,
  mudouRascunho,
  NOVA,
  podeLancar,
  rascunhoDe,
  semSeries,
  sessaoDoRascunho,
  type BlocoCorrecao,
  type Rascunho,
} from '@/dominio/correcao'
import { agora, diaEMes, hojeISO, somarDias } from '@/dominio/datas'
import { NOMES_GRUPO } from '@/dominio/grupos'
import { linhaDeCarga } from '@/dominio/linhaDeCarga'
import { configDaChave } from '@/dominio/unidades'
import { useInterceptarVoltar } from '@/nativo/voltar'
import { sincronizarAgora } from '@/nuvem/motor'
import type { ExercicioPlano } from '@/tipos'

type Pergunta = 'sair' | 'vazio' | 'repetido' | 'apagar'

interface Aberto {
  rascunho: Rascunho
  exercicios: ExercicioPlano[]
  esquecido: boolean
}

export default function CorrigirSessao() {
  const { id = '' } = useParams()
  const [busca] = useSearchParams()
  const esquecido = id === NOVA
  const data = busca.get('data') ?? ''
  const treinoId = busca.get('treino')
  const navigate = useNavigate()
  const [aberto, setAberto] = useState<Aberto | null>()

  useEffect(() => {
    let vivo = true
    async function carregar() {
      if (!esquecido) return abrirCorrecao(id)
      return dataVale(data, hojeISO(), '') && podeLancar(data, hojeISO())
        ? prepararEsquecido(data, treinoId)
        : null
    }
    void carregar().then((r) => {
      if (!vivo) return
      setAberto(
        r && {
          rascunho: rascunhoDe(r.sessao, r.series),
          exercicios: r.exercicios,
          esquecido,
        },
      )
    })
    return () => {
      vivo = false
    }
  }, [id, esquecido, data, treinoId])

  if (aberto === undefined) return <main className="min-h-dvh bg-background" aria-busy="true" />
  if (aberto === null) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-lg place-items-center bg-background px-4">
        <Vazio titulo="Treino não encontrado" texto="Ele pode ter sido desfeito.">
          <Button onClick={() => navigate('/', { replace: true })}>Voltar para o início</Button>
        </Vazio>
      </main>
    )
  }
  return <Editor {...aberto} />
}

function Editor({ rascunho: inicial, exercicios, esquecido }: Aberto) {
  const navigate = useNavigate()
  const perfil = usePerfil()
  const hoje = hojeISO()
  const [r, setR] = useState(inicial)
  const [linhaAberta, setLinhaAberta] = useState<string | null>(null)
  const [menu, setMenu] = useState<number | null>(null)
  const [trocando, setTrocando] = useState<number | null>(null)
  const [adicionando, setAdicionando] = useState(false)
  const [escolhendoAcademia, setEscolhendoAcademia] = useState(false)
  const [pergunta, setPergunta] = useState<Pergunta | null>(null)
  const [gravando, setGravando] = useState(false)
  const preparadas = useRef(inicial.series)

  const { sessao } = r
  const blocos = blocosDoRascunho(r.series, exercicios)
  const blocoMenu = blocos.find((b) => b.ordem === menu)
  const academia = academiaDoTreino(perfil, sessao.academiaId)
  const minima = esquecido ? somarDias(hoje, -DIAS_RETROATIVOS) : dataMaisAntiga(hoje, inicial.data)
  const dataOk = dataVale(r.data, hoje, minima)
  const horaOk = !dataOk || horarioVale(r, agora())

  const mudar = (parcial: Partial<Rascunho>) => setR((atual) => ({ ...atual, ...parcial }))
  const mudarSessao = (parcial: Partial<Rascunho['sessao']>) =>
    setR((atual) => ({ ...atual, sessao: { ...atual.sessao, ...parcial } }))

  function sair() {
    if (!esquecido) return abrirResumo()
    if (history.length > 1) navigate(-1)
    else navigate('/calendario', { replace: true })
  }

  function abrirResumo() {
    navigate(`/sessao/${sessao.id}/resumo`, { replace: true })
  }

  function voltar() {
    if (mudouRascunho(inicial, r)) setPergunta('sair')
    else sair()
  }
  useInterceptarVoltar(() => {
    voltar()
    return true
  })

  async function salvar(aceitou: { vazio?: boolean; repetido?: boolean } = {}) {
    if (gravando) return
    if (!dataOk || !horaOk) {
      return document.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus()
    }
    if (!esquecido && !mudouRascunho(inicial, r)) return sair()
    if (!aceitou.vazio && sessao.tipo === 'completa' && semSeries(r)) return setPergunta('vazio')
    setGravando(true)
    const mudouODia = esquecido || r.data !== inicial.data
    if (!aceitou.repetido && mudouODia && (await temOutroTreino(r.data, sessao.id))) {
      setGravando(false)
      return setPergunta('repetido')
    }
    try {
      await salvarCorrecao({ sessao: sessaoDoRascunho(r), series: r.series }, esquecido)
    } catch {
      setGravando(false)
      return void toast.error('Não deu para salvar. Nada foi mudado.')
    }
    void sincronizarAgora()
    toast.success(esquecido ? 'Treino registrado' : 'Treino corrigido')
    abrirResumo()
  }

  async function apagar() {
    const apagado = await apagarTreino(sessao.id)
    if (!apagado) return
    void sincronizarAgora()
    if (history.length > 1) navigate(-1)
    else navigate('/', { replace: true })
    toast('Treino apagado', {
      duration: 10_000,
      action: {
        label: 'Desfazer',
        onClick: () => void restaurarTreino(apagado).then(() => sincronizarAgora()),
      },
    })
  }

  async function adicionar(nome: string, quantas: number) {
    const novas = await seriesDoExercicio(sessaoDaConta(), nome, quantas)
    setR((atual) => {
      const ordem = atual.series.reduce((m, s) => Math.max(m, s.ordemExercicio + 1), 0)
      return {
        ...atual,
        series: [...atual.series, ...novas.map((s) => ({ ...s, ordemExercicio: ordem }))],
      }
    })
  }

  async function trocar(ordem: number, nome: string) {
    const antigas = blocos.find((b) => b.ordem === ordem)?.series ?? []
    const novas = new Map(
      (await seriesTrocadas(sessaoDaConta(), antigas, nome)).map((s) => [s.id, s]),
    )
    setR((atual) => ({ ...atual, series: atual.series.map((s) => novas.get(s.id) ?? s) }))
  }

  function refazer(mudanca: Partial<Rascunho>) {
    const novo = { ...r, ...mudanca }
    setR(novo)
    if (!esquecido || r.series !== preparadas.current || !dataVale(novo.data, hoje, minima)) return
    void seriesPreparadas(sessaoDoRascunho(novo), exercicios).then((series) =>
      setR((atual) => {
        if (atual.series !== preparadas.current || atual.data !== novo.data) return atual
        preparadas.current = series
        return { ...atual, series }
      }),
    )
  }

  const sessaoDaConta = () => (dataOk && horaOk ? sessaoDoRascunho(r) : sessao)

  const apagarSeries = (ids: string[]) =>
    setR((atual) => ({ ...atual, series: atual.series.filter((s) => !ids.includes(s.id)) }))

  const marcarTodas = () => mudar({ series: r.series.map((s) => ({ ...s, feita: true })) })

  function maisUma(b: BlocoCorrecao) {
    const nova = serieSeguinte(b.series, b.series[b.series.length - 1])
    mudar({ series: [...r.series, nova] })
    setLinhaAberta(nova.id)
  }

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-[max(32px,env(safe-area-inset-bottom))]">
      <TopoPilha
        titulo={esquecido ? 'Registrar treino' : 'Corrigir treino'}
        subtitulo={sessao.nomeTreino}
        aoVoltar={voltar}
        acao={
          <Button size="sm" className="px-4" disabled={gravando} onClick={() => void salvar()}>
            Salvar
          </Button>
        }
      />

      <div className="mt-2 flex flex-col gap-3">
        <section className="cartao flex flex-col gap-3 p-4" aria-labelledby="titulo-quando">
          <h2 id="titulo-quando" className="text-heading">
            Quando foi
          </h2>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(8.5rem,1fr))] gap-3">
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="text-label">Data</span>
              <Input
                type="date"
                value={r.data}
                min={minima}
                max={hoje}
                aria-invalid={!dataOk}
                aria-describedby={dataOk ? undefined : 'erro-data'}
                onChange={(e) => refazer({ data: e.target.value })}
                className="h-12 rounded-campo text-body"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1.5">
              <span className="text-label">Hora de início</span>
              <Input
                type="time"
                value={r.hora}
                aria-invalid={!horaOk}
                aria-describedby={horaOk ? undefined : 'erro-hora'}
                onChange={(e) => mudar({ hora: e.target.value })}
                className="h-12 rounded-campo text-body"
              />
            </label>
          </div>
          {!dataOk && (
            <p id="erro-data" role="alert" className="text-label text-perigo">
              {esquecido
                ? `Use uma data dos últimos ${DIAS_RETROATIVOS} dias.`
                : 'Use uma data de até 2 anos atrás, sem passar de hoje.'}
            </p>
          )}
          {!horaOk && (
            <p id="erro-hora" role="alert" className="text-label text-perigo">
              Escolha uma hora que já passou.
            </p>
          )}
          <Stepper
            rotulo="Duração (min)"
            valor={r.minutos}
            passo={5}
            min={1}
            max={DURACAO_MAX}
            inicial={60}
            aoMudar={(minutos) => mudar({ minutos })}
          />
          {academia &&
            (academiasVisiveis(perfil).length > 1 ? (
              <BotaoAcademia nome={academia.nome} aoAbrir={() => setEscolhendoAcademia(true)} />
            ) : (
              <p className="text-label text-muted-foreground">{academia.nome}</p>
            ))}
        </section>

        {esquecido && r.series.some((s) => !s.feita) && (
          <Button variant="secondary" className="w-full" onClick={marcarTodas}>
            <CheckCheck aria-hidden /> Marcar todas como feitas
          </Button>
        )}

        {blocos.map((b) => (
          <section key={b.ordem} className="cartao overflow-hidden" aria-label={b.nome}>
            <div className="flex items-start gap-1 p-3 pr-1 pb-1">
              <div className="min-w-0 flex-1">
                <h2 className="text-heading break-words">{b.nome}</h2>
                <p className="tabular text-label text-muted-foreground">
                  {NOMES_GRUPO[b.grupo]} · {b.series.filter((s) => s.feita).length}/
                  {b.series.length} séries
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Opções de ${b.nome}`}
                onClick={() => setMenu(b.ordem)}
              >
                <Ellipsis aria-hidden />
              </Button>
            </div>
            <div className="flex flex-col gap-1 px-2 pb-2">
              {b.series.map((s, i) => (
                <LinhaSerie
                  key={s.id}
                  serie={s}
                  numero={i + 1}
                  incrementoKg={b.plano?.incrementoKg ?? 2.5}
                  config={configDaChave(perfil, linhaDeCarga(perfil, s.chave, sessao.academiaId))}
                  aberta={linhaAberta === s.id}
                  aoAlternar={() => setLinhaAberta(linhaAberta === s.id ? null : s.id)}
                  aoMudar={(parcial) => mudar({ series: mudarSerie(r.series, s.id, parcial) })}
                  aoMarcar={(feita) => mudar({ series: mudarSerie(r.series, s.id, { feita }) })}
                  aoApagar={() => apagarSeries([s.id])}
                />
              ))}
              <Button
                variant="ghost"
                size="sm"
                className="self-start text-accent-text"
                onClick={() => maisUma(b)}
              >
                <Plus aria-hidden /> Série
              </Button>
            </div>
          </section>
        ))}

        <Button variant="outline" className="w-full" onClick={() => setAdicionando(true)}>
          <Plus aria-hidden /> Adicionar exercício
        </Button>

        <section className="cartao p-4" aria-label="Cardio">
          <CamposCardio
            titulo="Fez cardio?"
            cardios={sessao.cardios ?? []}
            antigo={sessao.cardios?.length ? null : sessao.cardioMin}
            aoMudar={(cardios) => mudarSessao(comCardios(cardios))}
          />
        </section>

        <section className="cartao p-4" aria-labelledby="titulo-sensacao">
          <h2 id="titulo-sensacao" className="mb-3 text-heading">
            Como foi o treino?
          </h2>
          <SeletorSensacao
            valor={sessao.sensacao}
            tituloId="titulo-sensacao"
            aoMudar={(sensacao) => mudarSessao({ sensacao })}
          />
          <label className="mt-3 flex flex-col gap-1.5">
            <span className="text-label">Notas</span>
            <textarea
              value={sessao.notas ?? ''}
              maxLength={500}
              rows={3}
              onChange={(e) => mudarSessao({ notas: e.target.value || null })}
              className="rounded-campo border border-input bg-transparent px-3 py-2.5 text-body outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </label>
        </section>

        {!esquecido && (
          <Button variant="ghost" className="text-perigo" onClick={() => setPergunta('apagar')}>
            <Trash2 aria-hidden /> Apagar treino
          </Button>
        )}
      </div>

      <Folha aberta={!!blocoMenu} aoFechar={() => setMenu(null)} titulo={blocoMenu?.nome ?? ''}>
        <ul className="flex flex-col gap-1 pb-2">
          <OpcaoMenu
            icone={<Repeat2 aria-hidden />}
            texto="Trocar exercício"
            onClick={() => {
              setTrocando(menu)
              setMenu(null)
            }}
          />
          <OpcaoMenu
            icone={<Trash2 aria-hidden />}
            texto="Remover exercício"
            onClick={() => {
              if (blocoMenu) apagarSeries(blocoMenu.series.map((s) => s.id))
              setMenu(null)
            }}
          />
        </ul>
      </Folha>

      <FolhaTrocar
        aberta={trocando !== null}
        nome={blocos.find((b) => b.ordem === trocando)?.nome ?? ''}
        temFicha={false}
        aoFechar={() => setTrocando(null)}
        aoEscolher={(nome) => {
          const ordem = trocando
          setTrocando(null)
          if (ordem !== null) void trocar(ordem, nome)
        }}
      />

      <FolhaNome
        aberta={adicionando}
        titulo="Adicionar exercício"
        descricao="Entra só neste treino."
        acao="Adicionar"
        comSeries
        comCatalogo
        aoFechar={() => setAdicionando(false)}
        aoSalvar={adicionar}
      />

      <FolhaAcademias
        aberta={escolhendoAcademia}
        aoFechar={() => setEscolhendoAcademia(false)}
        perfil={perfil}
        atual={academia?.id}
        aoEscolher={(academiaId) => refazer({ sessao: { ...sessao, academiaId } })}
        titulo="Onde foi este treino?"
        comNova={false}
      />

      <Confirmar
        aberto={pergunta === 'sair'}
        aoFechar={() => setPergunta(null)}
        aoConfirmar={sair}
        titulo="Descartar as mudanças?"
        descricao="O que você mudou neste treino não será salvo."
        confirmar="Descartar"
        cancelar="Continuar editando"
        perigo
      />
      <Confirmar
        aberto={pergunta === 'vazio'}
        aoFechar={() => setPergunta(null)}
        aoConfirmar={() => void salvar({ vazio: true })}
        titulo="Salvar sem nenhuma série?"
        descricao="Nenhuma série está marcada. O treino vira só uma presença marcada."
        confirmar="Salvar assim"
        cancelar="Voltar"
      />
      <Confirmar
        aberto={pergunta === 'repetido'}
        aoFechar={() => setPergunta(null)}
        aoConfirmar={() => void salvar({ vazio: true, repetido: true })}
        titulo="Já tem um treino neste dia. Registrar outro?"
        confirmar="Registrar outro"
        cancelar="Voltar"
      />
      <Confirmar
        aberto={pergunta === 'apagar'}
        aoFechar={() => setPergunta(null)}
        aoConfirmar={() => void apagar()}
        titulo={`Apagar o treino de ${diaEMes(inicial.data)}?`}
        descricao="As séries dele saem do seu histórico."
        confirmar="Apagar treino"
        cancelar="Voltar"
        perigo
      />
    </main>
  )
}
