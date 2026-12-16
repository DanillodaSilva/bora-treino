import type {
  ConfigUnidade,
  DataISO,
  ExercicioPlano,
  SemanaLeve,
  Serie,
  Sessao,
  Treino,
  TrocaDeDia,
  Unidade,
} from '@/tipos'
import { soCardio } from './cardio'
import { hojeISO } from './datas'
import { formatoDaSerie, type FormatoSerie, type ValoresSerie } from './formatoSerie'
import { ordemDeExecucao } from './ordem'
import { agendaDaData } from './plano'
import { textoUltima } from './progressao'
import {
  configDaChave,
  fmtNaUnidade,
  formatoDoRegistro,
  naUnidade,
  planoNaUnidade,
  unidadeDaCarga,
  valorNaUnidade,
} from './unidades'
import { semanaLeveEm } from './estagnacao'
import { prepararSeries, textoPrimeiraVez, type OutraAcademia } from './prepararSeries'

export type ModoRegistroRapido = 'andamento' | 'diaTodo'

export const INCREMENTO_PADRAO = 2.5
export const NOME_TREINO_RAPIDO = 'Treino rápido'

export interface SerieRetrato {
  ordem: number
  feita: boolean
  pulada: boolean
  feitaEm: string | null
  editada: boolean
  cargaKg: number | null
  reps: number | null
  segundos?: number | null
  vez: number
}

export interface ExercicioRetrato {
  exercicioId: string | null
  chave: string
  nome: string
  ordem: number
  seriesPlanejadas: number
  incrementoKg: number
  unidade?: Unidade
  tipo?: 'tempo'
  conjunto?: string | null
  noLugarDe?: string
  primeiraVez?: true
  ultima: string | null
  series: SerieRetrato[]
}

export interface OutroRetrato {
  exercicioId: string
  chave: string
  nome: string
  treinoLetra: string
  incrementoKg: number
  unidade?: Unidade
  tipo?: 'tempo'
  cargaKg: number | null
  reps: number | null
  segundos?: number | null
  primeiraVez?: true
  ultima: string | null
}

export interface Retrato {
  versao: 2
  geradoEm: string
  data: DataISO
  ativo: boolean
  sessao: { id: string; treinoId: string | null; nomeTreino: string; provisoria: boolean } | null
  treino: { id: string; letra: string; nome: string } | null
  academia?: { id: string; nome: string }
  academias?: number
  exercicios: ExercicioRetrato[]
  outros: OutroRetrato[]
}

export interface EntradaAtivo {
  ligado: boolean
  modo: ModoRegistroRapido
  emAndamento: boolean
  treinoHoje: boolean
  concluidaHoje: boolean
}

export function retratoAtivo(e: EntradaAtivo): boolean {
  if (!e.ligado) return false
  if (e.emAndamento) return true
  return e.modo === 'diaTodo' && e.treinoHoje && !e.concluidaHoje
}

export interface ContextoDaChave {
  ultimas: Serie[]
  ultimaData: DataISO | null
  reserva: number | null
  outra?: OutraAcademia | null
}

export interface EstadoRetrato {
  ligado: boolean
  modo: ModoRegistroRapido
  sessao: Sessao | null
  seriesSessao: Serie[]
  sessoesHoje: Sessao[]
  treinos: Treino[]
  trocas?: TrocaDeDia[]
  exercicios: ExercicioPlano[]
  contextos: Map<string, ContextoDaChave>
  semanasLeves?: SemanaLeve[]
  unidades?: Record<string, ConfigUnidade>
  academia?: { id: string; nome: string } | null
  academias?: number
}

function deslocamento(agora: Date): string {
  const minutos = -agora.getTimezoneOffset()
  const sinal = minutos >= 0 ? '+' : '-'
  const abs = Math.abs(minutos)
  const hh = String(Math.floor(abs / 60)).padStart(2, '0')
  const mm = String(abs % 60).padStart(2, '0')
  return `${sinal}${hh}:${mm}`
}

export function isoLocal(agora: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return (
    `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}` +
    `T${p(agora.getHours())}:${p(agora.getMinutes())}:${p(agora.getSeconds())}${deslocamento(agora)}`
  )
}

function porOrdem<T extends { ordem: number }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.ordem - b.ordem)
}

interface Registro {
  unidade: Unidade
  tempo: boolean
  formato: FormatoSerie
}

type ComUnidades = Pick<EstadoRetrato, 'unidades'>

function registroDe({ unidades }: ComUnidades, chave: string, tempo: boolean): Registro {
  const { unidade } = unidadeDaCarga(configDaChave({ unidades }, chave), tempo)
  return { unidade, tempo, formato: formatoDoRegistro(unidade, tempo) }
}

export function chaveUltimas(chave: string, formato: FormatoSerie): string {
  return `${chave}|${formato}`
}

const SEM_CONTEXTO: ContextoDaChave = { ultimas: [], ultimaData: null, reserva: null }

function marcas({ unidade, tempo }: Registro): { unidade?: Unidade; tipo?: 'tempo' } {
  return { ...(tempo && { tipo: 'tempo' }), ...(unidade !== 'kg' && { unidade }) }
}

function ultimaDe(estado: EstadoRetrato, chave: string, r: Registro) {
  const contexto = estado.contextos.get(chaveUltimas(chave, r.formato)) ?? SEM_CONTEXTO
  if (contexto.outra)
    return { primeiraVez: true as const, ultima: textoPrimeiraVez(contexto.outra) }
  return {
    ultima: textoUltima(naUnidade(contexto.ultimas, r.unidade), fmtNaUnidade(r.unidade)),
  }
}

function valoresDoRetrato(s: ValoresSerie, { unidade, tempo }: Registro) {
  return {
    cargaKg: valorNaUnidade(s, unidade),
    reps: s.reps,
    ...(tempo && { segundos: s.segundos ?? null }),
  }
}

function sugeridas(
  estado: EstadoRetrato,
  ex: ExercicioPlano,
  r: Registro,
  hoje: DataISO,
  quantidade?: number,
) {
  return prepararSeries(ex, {
    ...(estado.contextos.get(chaveUltimas(ex.chave, r.formato)) ?? SEM_CONTEXTO),
    config: configDaChave({ unidades: estado.unidades }, ex.chave),
    semanaLeve: !!semanaLeveEm(estado.semanasLeves, ex.chave, hoje),
    quantidade,
  }).map((v) => valoresDoRetrato(v, r))
}

function blocosDaSessao(seriesSessao: Serie[]) {
  const grupos = new Map<number, Serie[]>()
  for (const s of seriesSessao) {
    grupos.set(s.ordemExercicio, [...(grupos.get(s.ordemExercicio) ?? []), s])
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a - b)
    .map(([ordem, series]) => {
      const ordenadas = porOrdem(series)
      const referencia = ordenadas.find((s) => !s.feita) ?? ordenadas[0]
      const tempo = formatoDaSerie(referencia) === 'tempo'
      return { ordem, series: ordenadas, referencia, tempo }
    })
}

type SemVez = Omit<ExercicioRetrato, 'series'> & { series: Omit<SerieRetrato, 'vez'>[] }

function comVez(exercicios: SemVez[]): ExercicioRetrato[] {
  const passos = ordemDeExecucao(exercicios)
  const vezes = new Map(passos.map((p, i) => [p.serie, i]))
  const juntos = new Set(passos.filter((p) => p.membros.length > 1).map((p) => p.bloco))
  return exercicios.map((e) => {
    const { conjunto, ...resto } = e
    return {
      ...resto,
      ...(juntos.has(e) && { conjunto }),
      series: e.series.map((s) => ({ ...s, vez: vezes.get(s)! })),
    }
  })
}

function exerciciosDaSessao(estado: EstadoRetrato): SemVez[] {
  const planos = new Map(estado.exercicios.map((e) => [e.id, e]))
  return blocosDaSessao(estado.seriesSessao).map(({ ordem, series, referencia, tempo }) => {
    const { exercicioId, chave } = referencia
    const plano = exercicioId ? planos.get(exercicioId) : undefined
    const registro = registroDe(estado, chave, tempo)
    const { trocadoDe } = referencia
    const original =
      trocadoDe &&
      (series.find((s) => s.chave === trocadoDe)?.nomeExercicio ??
        estado.exercicios.find((e) => e.chave === trocadoDe)?.nome)
    return {
      exercicioId,
      chave,
      nome: referencia.nomeExercicio,
      ordem,
      seriesPlanejadas: series.length,
      incrementoKg: registro.unidade === 'placa' ? 1 : (plano?.incrementoKg ?? INCREMENTO_PADRAO),
      ...marcas(registro),
      conjunto: referencia.conjunto ?? null,
      ...(original && { noLugarDe: original }),
      ...ultimaDe(estado, chave, registro),
      series: series.map((s) => ({
        ordem: s.ordem,
        feita: s.feita,
        pulada: false,
        feitaEm: s.feita ? s.feitaEm : null,
        editada: !!s.editada,
        ...valoresDoRetrato(s, registro),
      })),
    }
  })
}

function exerciciosDoPlano(
  estado: EstadoRetrato,
  planos: ExercicioPlano[],
  hoje: DataISO,
): SemVez[] {
  return porOrdem(planos).map((ex, ordem) => {
    const registro = registroDe(estado, ex.chave, ex.tipo === 'tempo')
    const series = sugeridas(estado, ex, registro, hoje)
    return {
      exercicioId: ex.id,
      chave: ex.chave,
      nome: ex.nome,
      ordem,
      seriesPlanejadas: series.length,
      incrementoKg: planoNaUnidade(ex, registro.unidade).incrementoKg,
      ...marcas(registro),
      conjunto: ex.conjunto ?? null,
      ...ultimaDe(estado, ex.chave, registro),
      series: series.map((v, i) => ({
        ordem: i,
        feita: false,
        pulada: false,
        feitaEm: null,
        editada: false,
        ...v,
      })),
    }
  })
}

export function montarRetrato(estado: EstadoRetrato, agora: Date): Retrato {
  const hoje = hojeISO(agora)
  const doDia = agendaDaData(estado.treinos, estado.trocas, hoje)[0] ?? null
  const treino = estado.sessao
    ? (estado.treinos.find((t) => t.id === estado.sessao!.treinoId) ?? null)
    : doDia
  const ativo = retratoAtivo({
    ligado: estado.ligado,
    modo: estado.modo,
    emAndamento: !!estado.sessao,
    treinoHoje: !!doDia,
    concluidaHoje: estado.sessoesHoje.some(
      (s) => s.data === hoje && s.status === 'concluida' && !soCardio(s),
    ),
  })
  const doTreino = treino ? estado.exercicios.filter((e) => e.treinoId === treino.id) : []
  const exercicios = estado.sessao
    ? exerciciosDaSessao(estado)
    : ativo
      ? exerciciosDoPlano(estado, doTreino, hoje)
      : []
  const outrosTreinos = porOrdem(estado.treinos.filter((t) => t.id !== treino?.id))
  const outros = outrosTreinos.flatMap((t) =>
    porOrdem(estado.exercicios.filter((e) => e.treinoId === t.id)).map((ex) => {
      const registro = registroDe(estado, ex.chave, ex.tipo === 'tempo')
      const [sugerida] = sugeridas(estado, ex, registro, hoje, 1)
      return {
        exercicioId: ex.id,
        chave: ex.chave,
        nome: ex.nome,
        treinoLetra: t.letra,
        incrementoKg: planoNaUnidade(ex, registro.unidade).incrementoKg,
        ...marcas(registro),
        ...sugerida,
        ...ultimaDe(estado, ex.chave, registro),
      }
    }),
  )
  return {
    versao: 2,
    geradoEm: isoLocal(agora),
    data: hoje,
    ativo,
    sessao: estado.sessao
      ? {
          id: estado.sessao.id,
          treinoId: estado.sessao.treinoId,
          nomeTreino: estado.sessao.nomeTreino,
          provisoria: false,
        }
      : null,
    treino: treino ? { id: treino.id, letra: treino.letra, nome: treino.nome } : null,
    ...(estado.academia && { academia: estado.academia, academias: estado.academias }),
    exercicios: comVez(exercicios),
    outros,
  }
}

export interface ChaveDoRetrato {
  chave: string
  formato: FormatoSerie
}

export function chavesDoRetrato(estado: Omit<EstadoRetrato, 'contextos'>): ChaveDoRetrato[] {
  const usadas = [
    ...blocosDaSessao(estado.seriesSessao).map((b) => ({
      chave: b.referencia.chave,
      tempo: b.tempo,
    })),
    ...estado.exercicios.map((e) => ({ chave: e.chave, tempo: e.tipo === 'tempo' })),
  ].map(({ chave, tempo }) => ({ chave, formato: registroDe(estado, chave, tempo).formato }))
  return [...new Map(usadas.map((u) => [chaveUltimas(u.chave, u.formato), u])).values()]
}
