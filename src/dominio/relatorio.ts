import type {
  ConfigUnidade,
  DataISO,
  ExercicioPlano,
  Ficha,
  Id,
  Objetivo,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'
import { academiaDoTreino, academiasVisiveis } from './academias'
import {
  deISO,
  diaDoMes,
  fimMes,
  hojeISO,
  inicioMes,
  inicioSemana,
  nomeDoMes,
  nomeMes,
  somarDias,
  somarMeses,
} from './datas'
import { diasTreinados, minutosDoTreino } from './estatisticas'
import { formatoDaSerie } from './formatoSerie'
import { linhaDe } from './linhaDeCarga'
import { criarAgenda, tituloDoTreino } from './plano'
import { volume } from './progressao'
import { unidadeDaSerie, valorDaQueda } from './quedas'
import { recordesEntre } from './resumoMes'
import { partesDaSerie } from './textoSerie'
import { configDaChave, fmtNaUnidade, KG } from './unidades'

export type TipoPeriodo = 'semana' | 'mes'

export interface Periodo {
  tipo: TipoPeriodo
  inicio: DataISO
  fim: DataISO
  emAndamento: boolean
}

type SerieDoRelatorio = Serie & { linha?: string }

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
  cardioMin: number
  checkin: boolean
  exercicios: ExercicioDoRelatorio[]
}

export interface Relatorio {
  periodo: Periodo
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
  }
  treinos: TreinoDoRelatorio[]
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
      cardioMin: s.cardioMin ?? 0,
      checkin,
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

export function montarRelatorio(e: EntradaRelatorio): Relatorio {
  const { periodo, perfil, ficha, hoje } = e
  const { inicio, fim } = periodo
  const ate = fim < hoje ? fim : hoje
  const sessoes = e.sessoes
    .filter((s) => s.status === 'concluida' && s.data >= inicio && s.data <= fim)
    .sort((a, b) => a.data.localeCompare(b.data) || (a.inicio ?? '').localeCompare(b.inicio ?? ''))
  const ids = new Set(sessoes.map((s) => s.id))
  const series = e.series.filter((s) => ids.has(s.sessaoId))
  const agenda = criarAgenda(
    e.treinos.filter((t) => t.fichaId === ficha?.id),
    perfil.trocasDeDia,
  )
  const desde = ficha && hojeISO(new Date(ficha.criadaEm))
  const anterior = moverPeriodo(periodo, -1, hoje)
  return {
    periodo,
    anterior: { inicio: anterior.inicio, fim: anterior.fim },
    aluno: {
      nome: perfil.nome,
      objetivo: perfil.objetivo,
      diasPorSemana: perfil.diasPorSemana,
      ficha: ficha?.nome ?? null,
    },
    totais: {
      feitos: diasTreinados(sessoes).size,
      planejados:
        desde && desde <= inicio
          ? datasEntre(inicio, ate).filter((d) => agenda(d).length > 0).length
          : null,
      minutos: sessoes.reduce((soma, s) => soma + minutosDoTreino(s), 0),
      series: series.filter((s) => s.feita).length,
      volumeKg: volume(series).volumeKg,
      recordes: recordesEntre(e.sessoes, e.series, inicio, fim).length,
      cardioMin: sessoes.reduce((soma, s) => soma + (s.cardioMin ?? 0), 0),
    },
    treinos: treinosFeitos(e, sessoes),
  }
}
