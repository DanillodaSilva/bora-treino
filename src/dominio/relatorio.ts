import type {
  ConfigUnidade,
  DataISO,
  ExercicioPlano,
  Ficha,
  Id,
  MetaSeries,
  Objetivo,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'
import { academiaDoTreino, academiasVisiveis } from './academias'
import { soCardio, textosDoCardio, totalDeCardio, type TotalDeCardio } from './cardio'
import { umaCasa, variacaoTotal } from './corpo'
import {
  deISO,
  diaDoMes,
  diferencaDias,
  fimMes,
  hojeISO,
  inicioMes,
  inicioSemana,
  nomeDoMes,
  nomeMes,
  somarDias,
  somarMeses,
} from './datas'
import { exerciciosParados } from './estagnacao'
import { diasTreinados, minutosDoTreino } from './estatisticas'
import { caixaDeFrase, fmtCarga, fmtPlacas, fmtTempo, numeroCarga } from './formatos'
import { ajusteDaSerie, formatoDaSerie, type FormatoSerie } from './formatoSerie'
import { linhaDe, linhaDeCarga, nomeNaLinha, partesDaLinha } from './linhaDeCarga'
import {
  linhasDaSemana,
  mediaPorSemana,
  metaDeSeries,
  seriesPorGrupo,
  situacaoNaMeta,
  type GrupoMusculo,
  type Situacao,
} from './musculos'
import { criarAgenda, tituloDoTreino, treinosQueSairam } from './plano'
import { e1rm, melhorSerie, volume } from './progressao'
import { unidadeDaSerie, valorDaQueda } from './quedas'
import { recordesEntre } from './resumoMes'
import { partesDaSerie } from './textoSerie'
import { configDaChave, fmtNaUnidade, KG, naUnidade } from './unidades'

export type TipoPeriodo = 'semana' | 'mes'

export interface Periodo {
  tipo: TipoPeriodo
  inicio: DataISO
  fim: DataISO
  emAndamento: boolean
}

type SerieDoRelatorio = Serie & { linha?: string }

const MAX_PESAGENS = 8

export interface EntradaRelatorio {
  periodo: Periodo
  hoje: DataISO
  perfil: Perfil
  ficha: Ficha | null
  treinos: Treino[]
  exercicios: ExercicioPlano[]
  sessoes: Sessao[]
  series: SerieDoRelatorio[]
  pesagens: Pesagem[]
}

export interface ExercicioDoRelatorio {
  nome: string
  series: string
  marcas: string[]
}

export interface TreinoDoRelatorio {
  id: Id
  data: DataISO
  titulo: string
  academia: string | null
  minutos: number
  cardios: string[]
  semSeries: boolean
  exercicios: ExercicioDoRelatorio[]
}

export interface LinhaDaEvolucao {
  linha: string
  nome: string
  anterior: string | null
  atual: string
  diferenca: string
  umRm: number | null
  recorde: boolean
  parado: boolean
}

export interface AnotacaoDoRelatorio {
  data: DataISO
  treino: string
  sensacao: Sessao['sensacao']
  texto: string | null
}

export interface SecoesDoRelatorio {
  evolucao: boolean
  musculos: boolean
  faltas: boolean
  peso: boolean
}

export interface Relatorio {
  periodo: Periodo
  ate: DataISO
  anterior: { inicio: DataISO; fim: DataISO }
  aluno: { nome: string; objetivo: Objetivo; diasPorSemana: number; ficha: string | null }
  totais: {
    feitos: number
    planejados: number | null
    minutos: number
    series: number
    volumeKg: number
    recordes: number
    cardioMin: number
    cardios: TotalDeCardio[]
  }
  treinos: TreinoDoRelatorio[]
  evolucao: LinhaDaEvolucao[]
  meta: MetaSeries
  musculos: { grupo: GrupoMusculo; series: number; situacao: Situacao }[]
  faltasDesde: DataISO | null
  faltas: { data: DataISO; treino: string }[]
  mudancas: { treino: string; de: DataISO; para: DataISO }[]
  trocas: { data: DataISO; de: string; para: string }[]
  peso: {
    primeiro: number
    ultimo: number
    variacao: number
    pesagens: { data: DataISO; kg: number }[]
  } | null
  anotacoes: AnotacaoDoRelatorio[]
}

export function periodoDe(tipo: TipoPeriodo, data: DataISO, hoje: DataISO): Periodo {
  const inicio = tipo === 'semana' ? inicioSemana(data) : inicioMes(data)
  const fim = tipo === 'semana' ? somarDias(inicio, 6) : fimMes(inicio)
  return { tipo, inicio, fim, emAndamento: inicio <= hoje && hoje <= fim }
}

export function moverPeriodo({ tipo, inicio }: Periodo, passos: number, hoje: DataISO): Periodo {
  const data = tipo === 'semana' ? somarDias(inicio, 7 * passos) : somarMeses(inicio, passos)
  return periodoDe(tipo, data, hoje)
}

export function temTreinoNoPeriodo(
  sessoes: Pick<Sessao, 'data' | 'status'>[],
  { inicio, fim }: Pick<Periodo, 'inicio' | 'fim'>,
): boolean {
  return sessoes.some((s) => s.status === 'concluida' && s.data >= inicio && s.data <= fim)
}

export function periodoInicial(
  tipo: TipoPeriodo,
  sessoes: Pick<Sessao, 'data' | 'status'>[],
  hoje: DataISO,
): Periodo {
  const atual = periodoDe(tipo, hoje, hoje)
  const passado = moverPeriodo(atual, -1, hoje)
  return temTreinoNoPeriodo(sessoes, passado) ? passado : atual
}

export function textoDoPeriodo({ inicio, fim }: Pick<Periodo, 'inicio' | 'fim'>): string {
  const ano = (data: DataISO) => deISO(data).getFullYear()
  const mes = (data: DataISO) => nomeMes(data).toLowerCase()
  const ate = `${diaDoMes(fim)} de ${mes(fim)}`
  if (ano(inicio) !== ano(fim)) return `${diaDoMes(inicio)} de ${mes(inicio)} a ${ate}`
  if (inicio.slice(0, 7) === fim.slice(0, 7)) return `${diaDoMes(inicio)} a ${ate}`
  return `${diaDoMes(inicio)} de ${nomeDoMes(inicio)} a ${ate}`
}

function configDaEscrita(s: SerieDoRelatorio, config: ConfigUnidade): ConfigUnidade {
  const temPlacas = s.placas !== null && s.placas !== undefined
  if (temPlacas && s.cargaKg === null) return { ...config, unidade: 'placa' }
  return config.unidade === 'placa' && !temPlacas ? KG : config
}

export function textoDaSerieFeita(s: SerieDoRelatorio, base: ConfigUnidade): string {
  const config = configDaEscrita(s, base)
  const unidade = unidadeDaSerie(s, config)
  const { carga, quantidade } = partesDaSerie(s, config)
  if (quantidade === null) return carga
  const semCarga = carga.startsWith('–') && formatoDaSerie(s) === 'carga'
  const principal = semCarga ? `${quantidade} reps` : `${carga} × ${quantidade}`
  const quedas = (s.quedas ?? []).map((q) => {
    const valor = valorDaQueda(q, unidade)
    const reps = q.reps ?? '–'
    return valor === null ? `${reps} reps` : `${fmtNaUnidade(unidade)(valor)} × ${reps}`
  })
  return [principal, ...quedas.map((q) => `queda ${q}`)].join(' + ')
}

export function textoDasSeries(series: SerieDoRelatorio[], config: ConfigUnidade): string {
  const grupos: { texto: string; vezes: number }[] = []
  for (const s of series) {
    const texto = textoDaSerieFeita(s, config)
    const ultimo = grupos.at(-1)
    if (ultimo?.texto === texto) ultimo.vezes++
    else grupos.push({ texto, vezes: 1 })
  }
  return grupos.map((g) => (g.vezes > 1 ? `${g.vezes} × (${g.texto})` : g.texto)).join(' · ')
}

function marcaDoPlano(feitas: number, linhas: number, planejadas: number | null): string | null {
  const alvo = planejadas ?? linhas
  if (feitas < alvo) return `(${feitas} de ${alvo} ${alvo === 1 ? 'série' : 'séries'})`
  return feitas > alvo ? `(+${feitas - alvo})` : null
}

function exerciciosDoTreino(
  sessao: Sessao,
  series: SerieDoRelatorio[],
  { perfil, exercicios }: EntradaRelatorio,
): ExercicioDoRelatorio[] {
  const blocos = new Map<string, SerieDoRelatorio[]>()
  const ordenadas = [...series].sort(
    (a, b) => a.ordemExercicio - b.ordemExercicio || a.ordem - b.ordem,
  )
  for (const s of ordenadas) {
    const id = `${s.ordemExercicio}|${s.chave}`
    blocos.set(id, [...(blocos.get(id) ?? []), s])
  }
  const lista = [...blocos.values()]
  return lista.map((bloco) => {
    const [primeira] = bloco
    const feitas = bloco.filter((s) => s.feita)
    const leve = bloco.some((s) => s.leve)
    const dividido = lista.some(
      (b) => b !== bloco && b[0].ordemExercicio === primeira.ordemExercicio,
    )
    const plano = exercicios.find((e) => e.id === primeira.exercicioId)
    const planoMudou = !plano || hojeISO(new Date(plano.atualizadoEm ?? 0)) > sessao.data
    const semPlano = planoMudou || leve || dividido || !!sessao.encurtada
    return {
      nome: primeira.nomeExercicio,
      series: textoDasSeries(feitas, configDaChave(perfil, linhaDe(primeira))),
      marcas: [
        marcaDoPlano(feitas.length, bloco.length, semPlano ? null : plano.series),
        leve ? 'leve' : null,
      ].filter((m) => m !== null),
    }
  })
}

function treinosFeitos(e: EntradaRelatorio, sessoes: Sessao[]): TreinoDoRelatorio[] {
  const variasAcademias = academiasVisiveis(e.perfil).length > 1
  const letras = new Map(e.treinos.map((t) => [t.id, t.letra]))
  return sessoes.map((s) => {
    const checkin = s.tipo === 'checkin'
    const academia = variasAcademias && !checkin ? academiaDoTreino(e.perfil, s.academiaId) : null
    return {
      id: s.id,
      data: s.data,
      titulo: tituloDoTreino(s.nomeTreino, letras.get(s.treinoId ?? '')),
      academia: academia?.nome ?? null,
      minutos: minutosDoTreino(s),
      cardios: textosDoCardio(s),
      semSeries: checkin && !soCardio(s),
      exercicios: checkin
        ? []
        : exerciciosDoTreino(
            s,
            e.series.filter((x) => x.sessaoId === s.id),
            e,
          ),
    }
  })
}

function datasEntre(inicio: DataISO, fim: DataISO): DataISO[] {
  const datas: DataISO[] = []
  for (let d = inicio; d <= fim; d = somarDias(d, 1)) datas.push(d)
  return datas
}

type Formato = FormatoSerie | 'placa'

function formatoDaLinha(s: SerieDoRelatorio): Formato {
  const formato = formatoDaSerie(s)
  return formato === 'carga' && s.placas !== null && s.placas !== undefined ? 'placa' : formato
}

const comSinal = (n: number, texto: string) => `${n > 0 ? '+' : '−'}${texto}`

function diferencaEntre(
  antes: SerieDoRelatorio,
  agora: SerieDoRelatorio,
  formato: Formato,
  em1rm: boolean,
): string {
  const de = em1rm ? e1rm(antes.cargaKg, antes.reps) : null
  const para = em1rm ? e1rm(agora.cargaKg, agora.reps) : null
  if (de !== null && para !== null) {
    const kg = umaCasa(para - de)
    const pct = umaCasa(((para - de) / de) * 100)
    if (!kg) return 'igual'
    return `${comSinal(kg, fmtCarga(Math.abs(kg)))} (${comSinal(pct, `${numeroCarga(Math.abs(pct))}%`)})`
  }
  const carga = (s: SerieDoRelatorio) =>
    (formato === 'corpo' ? ajusteDaSerie(s) : formato === 'placa' ? s.placas : s.cargaKg) ?? 0
  const cargas = carga(agora) - carga(antes)
  if (cargas) {
    const valor = Math.abs(cargas)
    return comSinal(cargas, formato === 'placa' ? fmtPlacas(valor) : fmtCarga(valor))
  }
  if (formato === 'tempo') {
    const segundos = (agora.segundos ?? 0) - (antes.segundos ?? 0)
    return segundos ? comSinal(segundos, fmtTempo(Math.abs(segundos))) : 'igual'
  }
  const reps = (agora.reps ?? 0) - (antes.reps ?? 0)
  if (!reps) return 'igual'
  return comSinal(reps, `${Math.abs(reps)} ${Math.abs(reps) === 1 ? 'rep' : 'reps'}`)
}

function evolucaoDasCargas(
  e: EntradaRelatorio,
  daFicha: ExercicioPlano[],
  anterior: Relatorio['anterior'],
): LinhaDaEvolucao[] {
  const { periodo, perfil, hoje } = e
  const ate = periodo.fim < hoje ? periodo.fim : hoje
  const datas = new Map(
    e.sessoes.filter((s) => s.status === 'concluida').map((s) => [s.id, s.data]),
  )
  const agrupar = (inicio: DataISO, fim: DataISO) => {
    const grupos = new Map<string, SerieDoRelatorio[]>()
    for (const s of e.series) {
      const data = datas.get(s.sessaoId)
      if (!s.feita || s.leve || !data || data < inicio || data > fim) continue
      const id = `${formatoDaLinha(s)}|${linhaDe(s)}`
      const lista = grupos.get(id)
      if (lista) lista.push(s)
      else grupos.set(id, [s])
    }
    return grupos
  }
  const antes = agrupar(anterior.inicio, anterior.fim)
  const jaFeitos = agrupar('', anterior.fim)
  const recordes = recordesEntre(e.sessoes, e.series, periodo.inicio, periodo.fim)
  const parados = new Set(
    [null, ...academiasVisiveis(perfil).map((a) => a.id)].flatMap((academiaId) =>
      exerciciosParados(daFicha, e, perfil, ate, academiaId).map(({ plano }) =>
        linhaDeCarga(perfil, plano.chave, academiaId),
      ),
    ),
  )
  const ordem = new Map(daFicha.map((x, i) => [x.chave, i] as const).reverse())
  const posicao = (linha: string) => ordem.get(partesDaLinha(linha).chave) ?? daFicha.length
  return [...agrupar(periodo.inicio, periodo.fim)]
    .flatMap(([id, doPeriodo]) => {
      const passadas = antes.get(id) ?? []
      const formato = formatoDaLinha(doPeriodo[0])
      const semKg =
        formato === 'placa' && [...doPeriodo, ...passadas].some((s) => s.cargaKg === null)
      const melhorDe = (series: SerieDoRelatorio[]) =>
        melhorSerie(semKg ? naUnidade(series, 'placa') : series)
      const atual = melhorDe(doPeriodo)
      if (!atual) return []
      const passada = melhorDe(passadas)
      const linha = linhaDe(atual)
      const daLinha = configDaChave(perfil, linha)
      const config = formato === 'placa' ? { ...daLinha, unidade: formato } : daLinha
      const em1rm = !semKg && (formato === 'carga' || formato === 'placa')
      const umRm = em1rm ? e1rm(atual.cargaKg, atual.reps) : null
      const escrever = (s: SerieDoRelatorio) =>
        textoDaSerieFeita({ ...s, quedas: undefined }, config)
      return [
        {
          linha,
          nome: nomeNaLinha(perfil, daFicha[posicao(linha)]?.nome ?? atual.nomeExercicio, linha),
          anterior: passada && escrever(passada),
          atual: escrever(atual),
          diferenca: passada
            ? diferencaEntre(passada, atual, formato, em1rm)
            : jaFeitos.has(id)
              ? 'sem comparação'
              : 'primeira vez',
          umRm,
          recorde: recordes.some(
            (r) =>
              r.chave === linha &&
              r.formato === formatoDaSerie(atual) &&
              (r.formato !== 'carga' || (umRm ?? 0) >= (e1rm(r.cargaKg, r.reps) ?? Infinity)),
          ),
          parado: em1rm && parados.has(linha),
        },
      ]
    })
    .sort((a, b) => posicao(a.linha) - posicao(b.linha) || a.nome.localeCompare(b.nome, 'pt-BR'))
}

function musculosDoPeriodo(
  { periodo, perfil, hoje, series, sessoes }: EntradaRelatorio,
  daFicha: ExercicioPlano[],
): Relatorio['musculos'] {
  const { tipo, inicio, fim } = periodo
  const total = seriesPorGrupo(series, sessoes, inicio, fim)
  const dias = diferencaDias(fim < hoje ? fim : hoje, inicio) + 1
  const meta = metaDeSeries(perfil)
  return linhasDaSemana(
    total,
    daFicha.map((x) => x.grupo),
  ).map(({ grupo, series: n }) => {
    const doPeriodo = tipo === 'mes' ? mediaPorSemana(n, Math.max(7, dias)) : n
    return { grupo, series: doPeriodo, situacao: situacaoNaMeta(doPeriodo, meta) }
  })
}

function trocasDeExercicio(e: EntradaRelatorio, sessoes: Sessao[]): Relatorio['trocas'] {
  const nomes = new Map([
    ...e.series.map((s) => [s.chave, s.nomeExercicio] as const),
    ...e.exercicios.map((x) => [x.chave, x.nome] as const),
  ])
  return sessoes.flatMap((sessao) => {
    const vistas = new Set<string>()
    return e.series
      .filter((s) => s.sessaoId === sessao.id && s.trocadoDe)
      .sort((a, b) => a.ordemExercicio - b.ordemExercicio)
      .flatMap((s) => {
        const id = `${s.trocadoDe}|${s.chave}`
        if (vistas.has(id)) return []
        vistas.add(id)
        const de = nomes.get(s.trocadoDe!) ?? caixaDeFrase(s.trocadoDe!)
        return [{ data: sessao.data, de, para: s.nomeExercicio }]
      })
  })
}

function pesoDoPeriodo(pesagens: Pesagem[], { inicio, fim }: Periodo): Relatorio['peso'] {
  const lista = pesagens
    .filter((p) => p.data >= inicio && p.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data))
  if (!lista.length) return null
  return {
    primeiro: lista[0].pesoKg,
    ultimo: lista.at(-1)!.pesoKg,
    variacao: variacaoTotal(lista) ?? 0,
    pesagens: lista.slice(-MAX_PESAGENS).map((p) => ({ data: p.data, kg: p.pesoKg })),
  }
}

export function montarRelatorio(e: EntradaRelatorio): Relatorio {
  const { periodo, perfil, ficha, hoje } = e
  const { inicio, fim } = periodo
  const ate = fim < hoje ? fim : hoje
  const sessoes = e.sessoes
    .filter((s) => s.status === 'concluida' && s.data >= inicio && s.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data) || (a.inicio ?? '').localeCompare(b.inicio ?? ''))
  const ids = new Set(sessoes.map((s) => s.id))
  const series = e.series.filter((s) => ids.has(s.sessaoId))
  const daFicha = e.treinos.filter((t) => t.fichaId === ficha?.id).sort((a, b) => a.ordem - b.ordem)
  const planos = daFicha.flatMap((t) =>
    e.exercicios.filter((x) => x.treinoId === t.id).sort((a, b) => a.ordem - b.ordem),
  )
  const agenda = criarAgenda(daFicha, perfil.trocasDeDia)
  const treinados = diasTreinados(sessoes)
  const comTreino = diasTreinados(sessoes.filter((s) => !soCardio(s)))
  const titulo = (t: Treino) => tituloDoTreino(t.nome, t.letra)
  const desde = ficha && hojeISO(new Date(ficha.criadaEm))
  const passado = moverPeriodo(periodo, -1, hoje)
  const anterior = { inicio: passado.inicio, fim: passado.fim }
  const treinos = treinosFeitos(e, sessoes)
  return {
    periodo,
    ate,
    anterior,
    aluno: {
      nome: perfil.nome,
      objetivo: perfil.objetivo,
      diasPorSemana: perfil.diasPorSemana,
      ficha: ficha?.nome ?? null,
    },
    totais: {
      feitos: treinados.size,
      planejados:
        desde && desde <= inicio
          ? datasEntre(inicio, ate).filter((d) => agenda(d).length > 0).length
          : null,
      minutos: sessoes.reduce((soma, s) => soma + minutosDoTreino(s), 0),
      series: series.filter((s) => s.feita).length,
      volumeKg: volume(series).volumeKg,
      recordes: recordesEntre(e.sessoes, e.series, inicio, fim).length,
      cardioMin: sessoes.reduce((soma, s) => soma + (s.cardioMin ?? 0), 0),
      cardios: totalDeCardio(sessoes),
    },
    treinos,
    evolucao: evolucaoDasCargas(e, planos, anterior),
    meta: metaDeSeries(perfil),
    musculos: musculosDoPeriodo(e, planos),
    faltasDesde: desde && desde > inicio ? desde : null,
    faltas: desde
      ? datasEntre(desde > inicio ? desde : inicio, ate)
          .filter((d) => d < hoje && !comTreino.has(d))
          .flatMap((data) => agenda(data).map(({ treino }) => ({ data, treino: titulo(treino) })))
      : [],
    mudancas: datasEntre(inicioSemana(inicio), fim).flatMap((de) =>
      treinosQueSairam(daFicha, perfil.trocasDeDia, de)
        .filter(({ para }) => de >= inicio || para >= inicio)
        .map(({ treino, para }) => ({ treino: `Treino ${treino.letra}`, de, para })),
    ),
    trocas: trocasDeExercicio(e, sessoes),
    peso: pesoDoPeriodo(e.pesagens, periodo),
    anotacoes: sessoes.flatMap((s, i) => {
      const texto = s.notas?.trim() || null
      if (!texto && !s.sensacao) return []
      return [{ data: s.data, treino: treinos[i].titulo, sensacao: s.sensacao, texto }]
    }),
  }
}
