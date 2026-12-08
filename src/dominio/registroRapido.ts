import type {
  ConfigUnidade,
  DataISO,
  ExercicioPlano,
  Serie,
  Sessao,
  Treino,
  Unidade,
} from '@/tipos'
import { diaSemana, hojeISO } from './datas'
import { treinoDoDia } from './plano'
import { preencher, textoUltima } from './progressao'
import { fmtNaUnidade, KG, naUnidade, planoNaUnidade, valorNaUnidade } from './unidades'

export type ModoRegistroRapido = 'andamento' | 'diaTodo'

export const INCREMENTO_PADRAO = 2.5
export const NOME_TREINO_RAPIDO = 'Treino rápido'

export interface SerieRetrato {
  ordem: number
  feita: boolean
  pulada: boolean
  cargaKg: number | null
  reps: number | null
}

export interface ExercicioRetrato {
  exercicioId: string | null
  chave: string
  nome: string
  ordem: number
  seriesPlanejadas: number
  incrementoKg: number
  unidade?: Unidade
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
  cargaKg: number | null
  reps: number | null
  ultima: string | null
}

export interface Retrato {
  versao: 1
  geradoEm: string
  data: DataISO
  ativo: boolean
  sessao: { id: string; treinoId: string | null; nomeTreino: string; provisoria: boolean } | null
  treino: { id: string; letra: string; nome: string } | null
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

export interface EstadoRetrato {
  ligado: boolean
  modo: ModoRegistroRapido
  sessao: Sessao | null
  seriesSessao: Serie[]
  sessoesHoje: Sessao[]
  treinos: Treino[]
  exercicios: ExercicioPlano[]
  ultimas: Map<string, Serie[]>
  reservas?: Map<string, number | null>
  unidades?: Record<string, ConfigUnidade>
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

function unidadeDe(estado: Pick<EstadoRetrato, 'unidades'>, chave: string): Unidade {
  return (estado.unidades?.[chave] ?? KG).unidade
}

function marcaUnidade(unidade: Unidade): { unidade?: Unidade } {
  return unidade === 'placa' ? { unidade } : {}
}

function ultimaNaUnidade(anteriores: Serie[], unidade: Unidade): string | null {
  return textoUltima(naUnidade(anteriores, unidade), fmtNaUnidade(unidade))
}

function exerciciosDaSessao(estado: EstadoRetrato): ExercicioRetrato[] {
  const planos = new Map(estado.exercicios.map((e) => [e.id, e]))
  const grupos = new Map<number, Serie[]>()
  for (const s of estado.seriesSessao) {
    const lista = grupos.get(s.ordemExercicio) ?? []
    lista.push(s)
    grupos.set(s.ordemExercicio, lista)
  }
  return [...grupos.entries()]
    .sort(([a], [b]) => a - b)
    .map(([ordem, series]) => {
      const ordenadas = porOrdem(series)
      const primeira = ordenadas[0]
      const plano = primeira.exercicioId ? planos.get(primeira.exercicioId) : undefined
      const unidade = unidadeDe(estado, primeira.chave)
      return {
        exercicioId: primeira.exercicioId,
        chave: primeira.chave,
        nome: primeira.nomeExercicio,
        ordem,
        seriesPlanejadas: ordenadas.length,
        incrementoKg: unidade === 'placa' ? 1 : (plano?.incrementoKg ?? INCREMENTO_PADRAO),
        ...marcaUnidade(unidade),
        ultima: ultimaNaUnidade(estado.ultimas.get(primeira.chave) ?? [], unidade),
        series: ordenadas.map((s) => ({
          ordem: s.ordem,
          feita: s.feita,
          pulada: false,
          cargaKg: valorNaUnidade(s, unidade),
          reps: s.reps,
        })),
      }
    })
}

function exerciciosDoPlano(estado: EstadoRetrato, planos: ExercicioPlano[]) {
  return porOrdem(planos).map((ex, idx) => {
    const anteriores = estado.ultimas.get(ex.chave) ?? []
    const unidade = unidadeDe(estado, ex.chave)
    const plano = planoNaUnidade(ex, unidade)
    return {
      exercicioId: ex.id,
      chave: ex.chave,
      nome: ex.nome,
      ordem: idx,
      seriesPlanejadas: ex.series,
      incrementoKg: plano.incrementoKg,
      ...marcaUnidade(unidade),
      ultima: ultimaNaUnidade(anteriores, unidade),
      series: preencher(
        plano,
        naUnidade(anteriores, unidade),
        plano.series,
        estado.reservas?.get(ex.chave) ?? null,
      ).map((b, i) => ({
        ordem: i,
        feita: false,
        pulada: false,
        cargaKg: b.cargaKg,
        reps: b.reps,
      })),
    }
  })
}

export function montarRetrato(estado: EstadoRetrato, agora: Date): Retrato {
  const hoje = hojeISO(agora)
  const doDia = treinoDoDia(estado.treinos, diaSemana(hoje))
  const treino = estado.sessao
    ? (estado.treinos.find((t) => t.id === estado.sessao!.treinoId) ?? null)
    : doDia
  const ativo = retratoAtivo({
    ligado: estado.ligado,
    modo: estado.modo,
    emAndamento: !!estado.sessao,
    treinoHoje: !!doDia,
    concluidaHoje: estado.sessoesHoje.some((s) => s.data === hoje && s.status === 'concluida'),
  })
  const doTreino = treino ? estado.exercicios.filter((e) => e.treinoId === treino.id) : []
  const exercicios = estado.sessao
    ? exerciciosDaSessao(estado)
    : ativo
      ? exerciciosDoPlano(estado, doTreino)
      : []
  const outrosTreinos = porOrdem(estado.treinos.filter((t) => t.id !== treino?.id))
  const outros = outrosTreinos.flatMap((t) =>
    porOrdem(estado.exercicios.filter((e) => e.treinoId === t.id)).map((ex) => {
      const anteriores = estado.ultimas.get(ex.chave) ?? []
      const unidade = unidadeDe(estado, ex.chave)
      const plano = planoNaUnidade(ex, unidade)
      const [sugerida] = preencher(
        plano,
        naUnidade(anteriores, unidade),
        1,
        estado.reservas?.get(ex.chave) ?? null,
      )
      return {
        exercicioId: ex.id,
        chave: ex.chave,
        nome: ex.nome,
        treinoLetra: t.letra,
        incrementoKg: plano.incrementoKg,
        ...marcaUnidade(unidade),
        cargaKg: sugerida?.cargaKg ?? null,
        reps: sugerida?.reps ?? null,
        ultima: ultimaNaUnidade(anteriores, unidade),
      }
    }),
  )
  return {
    versao: 1,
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
    exercicios,
    outros,
  }
}

export function chavesDoRetrato(estado: Omit<EstadoRetrato, 'ultimas'>): string[] {
  return [
    ...new Set([
      ...estado.seriesSessao.map((s) => s.chave),
      ...estado.exercicios.map((e) => e.chave),
    ]),
  ]
}
