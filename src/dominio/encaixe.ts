import type { DataISO, ExercicioPlano, Grupo, Id, Sessao, Treino, TrocaDeDia } from '@/tipos'
import { soCardio, type DadosSoCardio } from './cardio'
import { diasDaSemana, inicioSemana, somarDias } from './datas'
import { contarNaSemana, diasTreinados } from './estatisticas'
import { criarAgenda } from './plano'
import { unirTrocas } from './trocas'

const SERIES_PRINCIPAL = 3
const SECUNDARIOS: Grupo[] = ['abdomen', 'panturrilha', 'antebraco', 'cardio', 'outro']

export type TreinoEncaixe = Pick<Treino, 'id' | 'letra' | 'nome' | 'dias' | 'ordem'>

export interface EntradaEncaixe<T extends TreinoEncaixe = TreinoEncaixe> {
  treinos: T[]
  exercicios: Record<Id, Pick<ExercicioPlano, 'grupo' | 'series'>[]>
  sessoes: (Pick<Sessao, 'data' | 'status' | 'treinoId'> & DadosSoCardio)[]
  trocas?: TrocaDeDia[]
  diasPorSemana: number
  hoje: DataISO
  desde?: DataISO
}

export interface DiaCandidato {
  data: DataISO
  conflito: Grupo | null
}

export interface TreinoPerdido<T extends TreinoEncaixe = TreinoEncaixe> {
  treino: T
  de: DataISO
  planejado: DataISO
  sugestao: DataISO
  candidatos: DiaCandidato[]
}

export function gruposPrincipais(exercicios: Pick<ExercicioPlano, 'grupo' | 'series'>[]): Grupo[] {
  const series = new Map<Grupo, number>()
  for (const e of exercicios) series.set(e.grupo, (series.get(e.grupo) ?? 0) + e.series)
  return [...series]
    .filter(([grupo, total]) => total >= SERIES_PRINCIPAL && !SECUNDARIOS.includes(grupo))
    .map(([grupo]) => grupo)
}

export function diasLivres(
  e: Omit<EntradaEncaixe, 'diasPorSemana' | 'desde'>,
  treinoId: Id,
  planejado: DataISO,
): DiaCandidato[] {
  const agenda = criarAgenda(e.treinos, e.trocas)
  const concluidas = e.sessoes.filter((s) => s.status === 'concluida' && !soCardio(s))
  const gruposDe = (id: Id | null) => gruposPrincipais((id && e.exercicios[id]) || [])
  const alvo = gruposDe(treinoId)
  const gruposDoDia = (data: DataISO): Grupo[] => {
    const feitas = concluidas.filter((s) => s.data === data)
    if (feitas.length) return feitas.flatMap((s) => gruposDe(s.treinoId))
    if (data < e.hoje) return []
    return agenda(data)
      .filter((x) => !(x.treino.id === treinoId && data === planejado))
      .flatMap((x) => gruposDe(x.treino.id))
  }
  return diasDaSemana(inicioSemana(e.hoje))
    .filter((d) => d >= e.hoje && !agenda(d).length && !concluidas.some((s) => s.data === d))
    .map((data) => {
      const perto = [somarDias(data, -1), somarDias(data, 1)].flatMap(gruposDoDia)
      return { data, conflito: alvo.find((g) => perto.includes(g)) ?? null }
    })
}

export function treinoPerdido<T extends TreinoEncaixe>(
  e: EntradaEncaixe<T>,
): TreinoPerdido<T> | null {
  if (e.sessoes.some((s) => s.status === 'em_andamento')) return null
  const sessoes = e.sessoes.filter((s) => !soCardio(s))
  const semana = diasDaSemana(inicioSemana(e.hoje))
  if (contarNaSemana(diasTreinados(sessoes), semana[0]) >= e.diasPorSemana) return null

  const agenda = criarAgenda(e.treinos, e.trocas)
  const trocas = unirTrocas(e.trocas)
  const passados = semana.filter((d) => d < e.hoje && (!e.desde || d >= e.desde))
  const feitas = sessoes.filter((s) => s.status === 'concluida' && semana.includes(s.data))

  const perdidos = passados.flatMap((data) =>
    agenda(data).map(({ treino, troca }) => ({ treino, planejado: data, de: troca?.de ?? data })),
  )
  for (const { treino, planejado, de } of perdidos) {
    const datas = perdidos.filter((p) => p.treino.id === treino.id).length
    if (feitas.filter((s) => s.treinoId === treino.id).length >= datas) continue
    if (feitas.some((s) => s.data === planejado)) continue
    if (trocas.some((t) => t.de === de && t.treinoId === treino.id && t.para === null)) continue
    const candidatos = diasLivres(e, treino.id, planejado)
    const livre = candidatos.find((c) => !c.conflito)
    if (livre) return { treino, de, planejado, sugestao: livre.data, candidatos }
  }
  return null
}
