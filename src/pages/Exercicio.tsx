import { CirclePlay, Lightbulb, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ChaveCargaPorAcademia } from '@/components/academias/ChaveCargaPorAcademia'
import { SeletorAcademia } from '@/components/academias/SeletorAcademia'
import { FolhaComoFazer } from '@/components/capi/treino/FolhaComoFazer'
import { guiaDoExercicio } from '@/components/capi/treino/guias'
import { Barras } from '@/components/graficos/Barras'
import { Linha } from '@/components/graficos/Linha'
import { COR } from '@/components/graficos/tema'
import { CartaoSemanaLeve } from '@/components/estagnacao/CartaoSemanaLeve'
import { SaidasParado } from '@/components/estagnacao/SaidasParado'
import { CartaoMeta } from '@/components/metas/CartaoMeta'
import { TopoPilha } from '@/components/shared/TopoPilha'
import { Vazio } from '@/components/shared/Vazio'
import { Button } from '@/components/ui/button'
import { useFichaAtiva, useHistorico, usePerfil } from '@/db/consultas'
import { academiaDeAgora } from '@/dominio/academias'
import { dataCurta, dataPorExtenso, hojeISO } from '@/dominio/datas'
import { exerciciosParados, semanaLeveEm } from '@/dominio/estagnacao'
import { fmtAjuste, fmtInteiro, fmtTempo, fmtVolume, numeroCarga } from '@/dominio/formatos'
import type { FormatoSerie } from '@/dominio/formatoSerie'
import { NOMES_GRUPO } from '@/dominio/grupos'
import {
  academiaDaLinha,
  linhaDaMeta,
  linhaDe,
  linhaDeCarga,
  partesDaLinha,
} from '@/dominio/linhaDeCarga'
import { alvoEm1rm, metasAtivas, situacaoDaMeta, textoDoAlvo, tipoDaMeta } from '@/dominio/metas'
import {
  e1rm,
  historicoPorChave,
  noPeriodo,
  sugestaoCarga,
  sugestaoTempo,
  textoDaMelhor,
  textoSeries,
  variacaoPct,
  type Periodo,
} from '@/dominio/progressao'
import {
  configDaChave,
  fmtNaUnidade,
  naUnidade,
  noFormato,
  planoNaUnidade,
} from '@/dominio/unidades'
import { useAgora } from '@/lib/useAgora'
import { cn } from '@/lib/utils'

const PERIODOS: { valor: Periodo; rotulo: string }[] = [
  { valor: '4s', rotulo: '4 semanas' },
  { valor: '12s', rotulo: '12 semanas' },
  { valor: '6m', rotulo: '6 meses' },
  { valor: 'tudo', rotulo: 'Tudo' },
]

const FOLGA_DA_META = 1.4

const TITULOS: Partial<Record<FormatoSerie, string>> = {
  corpo: 'Repetições da melhor série',
  tempo: 'Tempo da melhor série',
}

export default function Exercicio() {
  const chave = decodeURIComponent(useParams().chave ?? '')
  const navigate = useNavigate()
  const novaMeta = (useLocation().state as { novaMeta?: boolean } | null)?.novaMeta === true
  const historico = useHistorico()
  const ficha = useFichaAtiva()
  const perfil = usePerfil()
  const hoje = hojeISO(useAgora())
  const [ensinando, setEnsinando] = useState(false)
  const [periodo, setPeriodo] = useState<Periodo>('12s')
  const [busca, setBusca] = useSearchParams()
  const pedida = busca.get('academia')

  const { linha, academias } = useMemo(() => {
    const linhas = new Map<string, string>()
    for (const s of historico?.series ?? [])
      if (s.feita && s.chave === chave) linhas.set(linhaDe(s), s.sessaoId)
    const registradas = [...linhas.keys()]
    const atual = linhaDeCarga(
      perfil,
      chave,
      pedida ?? academiaDeAgora(perfil, historico?.sessoes)?.id,
    )
    const tem = !!pedida || !registradas.length || linhas.has(atual)
    return {
      linha: tem ? atual : registradas.at(-1)!,
      academias: registradas
        .flatMap((l) => academiaDaLinha(perfil, l) ?? [])
        .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm)),
    }
  }, [historico, perfil, chave, pedida])
  const academia = academiaDaLinha(perfil, linha)

  const dados = useMemo(() => {
    if (!historico) return null
    const config = configDaChave(perfil, linha)
    const emPlacas = config.unidade === 'placa' && !config.kgPorPlaca
    const fmt = fmtNaUnidade(emPlacas ? 'placa' : 'kg')
    const doExercicio = naUnidade(
      historico.series.filter((s) => linhaDe(s) === linha),
      emPlacas ? 'placa' : 'kg',
    )
    const pontos = historicoPorChave(historico.sessoes, doExercicio).get(linha) ?? []
    const plano = ficha
      ? Object.values(ficha.exercicios)
          .flat()
          .find((e) => e.chave === chave)
      : undefined
    const anterior = historico.series.findLast((s) => s.chave === chave)
    const ultimo = pontos.at(-1)
    const formato = ultimo?.formato ?? 'carga'
    const ultimaSerie = ultimo
      ? noFormato(doExercicio, formato)
          .filter((s) => s.sessaoId === ultimo.sessaoId)
          .sort((a, b) => a.ordem - b.ordem)
      : []
    const tempo = plano?.tipo === 'tempo'
    return {
      nome: plano?.nome ?? anterior?.nomeExercicio ?? chave,
      grupo: plano?.grupo ?? anterior?.grupo ?? null,
      pontos,
      formato,
      tempo,
      sugestao: plano
        ? tempo
          ? sugestaoTempo(ultimaSerie, plano)
          : sugestaoCarga(
              naUnidade(ultimaSerie, config.unidade),
              planoNaUnidade(plano, config.unidade),
              fmtNaUnidade(config.unidade),
            )
        : null,
      plano,
      emPlacas,
      fmt,
    }
  }, [historico, ficha, chave, linha, perfil])

  const meta = metasAtivas(perfil?.metasCarga).find((m) => linhaDaMeta(perfil, m) === linha)
  const tipo = tipoDaMeta(
    configDaChave(perfil, linha),
    dados?.plano ? dados.tempo : dados?.formato === 'tempo',
  )
  const situacao = useMemo(
    () =>
      historico && meta
        ? situacaoDaMeta(
            historico,
            { ...meta, chave: linha },
            { tipo, hoje, naFicha: !!dados?.plano },
          )
        : null,
    [historico, meta, linha, tipo, hoje, dados],
  )

  const leve = dados?.plano ? semanaLeveEm(perfil?.semanasLeves, chave, hoje) : null
  const parado = useMemo(() => {
    if (!ficha || !historico) return null
    const iguais = Object.values(ficha.exercicios)
      .flat()
      .filter((e) => e.chave === chave)
    return (
      exerciciosParados(iguais, historico, perfil, hoje, partesDaLinha(linha).academiaId)[0] ?? null
    )
  }, [ficha, historico, perfil, chave, linha, hoje])

  const voltar = () => (history.length > 1 ? navigate(-1) : navigate('/progresso'))

  if (!dados || !historico || perfil === undefined)
    return <main className="min-h-dvh bg-background" aria-busy="true" />

  const visiveis = noPeriodo(dados.pontos, periodo, hoje)
  const recordes = dados.pontos.filter((p) => p.recorde).reverse()
  const comCarga = dados.formato === 'carga'
  const variacao = comCarga ? variacaoPct(dados.pontos) : null
  const alvo1rm =
    meta?.tipo === 'carga' && tipo === 'carga' ? alvoEm1rm(meta.alvo, meta.reps) : null
  const cabeNoGrafico =
    alvo1rm !== null && alvo1rm <= FOLGA_DA_META * Math.max(...visiveis.map((p) => p.e1rm ?? 0))
  const comVolume =
    !dados.emPlacas && dados.formato !== 'tempo' && (comCarga || visiveis.some((p) => p.volumeKg))

  const cartaoMeta = (dados.pontos.length > 0 || meta) && (
    <CartaoMeta
      key={linha}
      exercicio={{ chave, nome: dados.nome, linha }}
      perfil={perfil}
      situacao={situacao}
      tipo={tipo}
      historico={historico}
      hoje={hoje}
      incrementoKg={dados.plano?.incrementoKg ?? 2.5}
      ajusteKg={dados.pontos.at(-1)?.ajusteKg ?? 0}
      abrirJa={novaMeta}
    />
  )

  return (
    <main className="mx-auto min-h-dvh max-w-lg bg-background px-4 pb-10">
      <TopoPilha
        titulo={dados.nome}
        subtitulo={
          [dados.grupo && NOMES_GRUPO[dados.grupo], academias.length < 2 && academia?.nome]
            .filter(Boolean)
            .join(' · ') || undefined
        }
        aoVoltar={voltar}
      />
      {guiaDoExercicio(dados.nome) && (
        <Button variant="secondary" className="mt-2 w-full" onClick={() => setEnsinando(true)}>
          <CirclePlay aria-hidden /> Como fazer
        </Button>
      )}
      <FolhaComoFazer nome={ensinando ? dados.nome : null} aoFechar={() => setEnsinando(false)} />

      {academias.length > 1 && (
        <div className="mt-2">
          <SeletorAcademia
            academias={academias}
            atual={academia?.id}
            aoEscolher={(id) => setBusca({ academia: id }, { replace: true })}
          />
        </div>
      )}

      {!dados.pontos.length ? (
        <div className="mt-2 flex flex-col gap-3">
          {cartaoMeta}
          <section className="cartao">
            <Vazio
              titulo="Sem registros ainda"
              texto="Faça este exercício num treino e a evolução aparece aqui."
            />
          </section>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-3">
          {parado && (
            <SaidasParado
              {...parado}
              linha={linha}
              config={configDaChave(perfil, linha)}
              hoje={hoje}
            />
          )}
          {leve && <CartaoSemanaLeve semana={leve} />}
          {cartaoMeta}
          <div
            role="radiogroup"
            aria-label="Período"
            className="grid h-12 grid-cols-4 gap-1 rounded-botao bg-card-2 p-1"
          >
            {PERIODOS.map((p) => (
              <button
                key={p.valor}
                type="button"
                role="radio"
                aria-checked={periodo === p.valor}
                onClick={() => setPeriodo(p.valor)}
                className={cn(
                  'rounded-campo text-label transition-colors',
                  periodo === p.valor
                    ? 'bg-card font-semibold text-foreground shadow-sm'
                    : 'text-muted-foreground',
                )}
              >
                {p.rotulo}
              </button>
            ))}
          </div>

          <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-1rm">
            <div className="flex items-baseline justify-between gap-2 px-1">
              <h2 id="titulo-1rm" className="text-heading">
                {TITULOS[dados.formato] ?? (dados.emPlacas ? 'Placas por treino' : '1RM estimado')}
              </h2>
              {variacao !== null && !dados.emPlacas && (
                <span className="tabular text-label text-muted-foreground">
                  {variacao > 0 ? '+' : ''}
                  {variacao}% desde o início
                </span>
              )}
            </div>
            {alvo1rm !== null && visiveis.length > 0 && !cabeNoGrafico && (
              <p className="tabular px-1 text-label text-muted-foreground">
                Meta: {textoDoAlvo(meta!)}
              </p>
            )}
            {visiveis.length && dados.formato === 'corpo' ? (
              <Linha
                titulo="Repetições da melhor série por treino"
                dados={visiveis.map((p) => ({
                  data: p.data,
                  reps: p.reps ?? null,
                  detalhe: fmtAjuste(p.ajusteKg ?? 0),
                }))}
                series={[{ chave: 'reps', nome: 'Repetições', cor: COR.serie1 }]}
                formatar={fmtInteiro}
              />
            ) : visiveis.length && dados.formato === 'tempo' ? (
              <Linha
                titulo="Tempo da melhor série por treino"
                dados={visiveis.map((p) => ({
                  data: p.data,
                  segundos: p.segundos ?? null,
                  ...(p.cargaKg && { detalhe: dados.fmt(p.cargaKg) }),
                }))}
                series={[{ chave: 'segundos', nome: 'Tempo', cor: COR.serie1 }]}
                formatar={fmtTempo}
              />
            ) : visiveis.length && dados.emPlacas ? (
              <Linha
                titulo="Placas da melhor série por treino"
                dados={visiveis.map((p) => ({ data: p.data, carga: p.cargaKg }))}
                series={[{ chave: 'carga', nome: 'Placas da melhor série', cor: COR.serie1 }]}
                formatar={(v) => fmtInteiro(v)}
              />
            ) : visiveis.length ? (
              <Linha
                titulo="1RM estimado e carga da melhor série por treino"
                dados={visiveis.map((p) => ({ data: p.data, e1rm: p.e1rm, carga: p.cargaKg }))}
                series={[
                  { chave: 'e1rm', nome: '1RM estimado', cor: COR.serie1 },
                  { chave: 'carga', nome: 'Carga da melhor série', cor: COR.serie2 },
                ]}
                formatar={(v) => numeroCarga(v)}
                meta={
                  cabeNoGrafico ? { valor: alvo1rm, rotulo: `Meta: ${textoDoAlvo(meta!)}` } : null
                }
              />
            ) : (
              <p className="px-1 pb-2 text-label text-muted-foreground">
                Nenhum treino neste período.
              </p>
            )}
          </section>

          {visiveis.length > 0 && comVolume && (
            <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-volume">
              <h2 id="titulo-volume" className="px-1 text-heading">
                Volume por treino
              </h2>
              <Barras
                titulo="Volume por treino"
                dados={visiveis.map((p) => ({ rotulo: dataCurta(p.data), volume: p.volumeKg }))}
                series={[{ chave: 'volume', nome: 'Volume', cor: COR.serie1 }]}
                formatar={(v) => fmtInteiro(v)}
                rotuloDica={(r) => `Treino de ${r}`}
              />
            </section>
          )}

          <section className="cartao flex flex-col gap-2 p-3" aria-labelledby="titulo-sugestao">
            <h2 id="titulo-sugestao" className="flex items-center gap-2 px-1 text-heading">
              <Lightbulb className="size-5 text-accent-text" aria-hidden /> Sugestão atual
            </h2>
            <p className="px-1 text-body">
              {dados.sugestao
                ? `${dados.sugestao.texto} no próximo treino.`
                : dados.plano
                  ? dados.tempo
                    ? 'Faça o tempo máximo em todas as séries para subir 5 segundos.'
                    : 'Use a mesma carga em todas as séries até bater as repetições máximas.'
                  : 'Este exercício não está na ficha ativa.'}
            </p>
          </section>

          {recordes.length > 0 && (
            <section className="cartao flex flex-col p-1.5" aria-labelledby="titulo-recordes">
              <h2
                id="titulo-recordes"
                className="flex items-center gap-2 px-2.5 pt-2 pb-1 text-heading"
              >
                <Trophy className="size-5 text-recorde" aria-hidden /> Recordes
              </h2>
              <ul>
                {recordes.map((p) => {
                  const est =
                    dados.emPlacas || !comCarga ? null : e1rm(p.recorde!.cargaKg, p.recorde!.reps)
                  return (
                    <li
                      key={p.sessaoId}
                      className="flex min-h-12 items-center gap-3 border-t border-border px-2.5 py-2"
                    >
                      <span className="tabular flex-1 text-body font-semibold">
                        {textoDaMelhor(p.recorde!, dados.fmt)}
                        {est !== null && (
                          <span className="font-normal text-muted-foreground">
                            {' '}
                            · 1RM est. {fmtInteiro(est)} kg
                          </span>
                        )}
                      </span>
                      <span className="text-label text-muted-foreground">{dataCurta(p.data)}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          <section className="cartao flex flex-col p-1.5" aria-labelledby="titulo-sessoes">
            <h2 id="titulo-sessoes" className="px-2.5 pt-2 pb-1 text-heading">
              Treinos
            </h2>
            <table className="w-full text-left">
              <thead className="sr-only">
                <tr>
                  <th scope="col">Data</th>
                  <th scope="col">Séries</th>
                  <th scope="col">Volume</th>
                </tr>
              </thead>
              <tbody>
                {[...dados.pontos].reverse().map((p) => (
                  <tr key={p.sessaoId} className="border-t border-border">
                    <td className="w-16 px-2.5 py-2.5 align-top text-label text-muted-foreground">
                      <span title={dataPorExtenso(p.data)}>{dataCurta(p.data)}</span>
                    </td>
                    <td className="tabular py-2.5 align-top text-label">
                      {textoSeries(p.series)}
                      {dados.emPlacas && ' placas'}
                    </td>
                    <td className="tabular px-2.5 py-2.5 text-right align-top text-label whitespace-nowrap text-muted-foreground">
                      {comVolume ? fmtVolume(p.volumeKg) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </div>
      )}
      <div className="mt-3">
        <ChaveCargaPorAcademia chave={chave} />
      </div>
    </main>
  )
}
