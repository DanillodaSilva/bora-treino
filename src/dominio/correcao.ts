import type { DataISO, ExercicioPlano, Serie, Sessao } from '@/tipos'
import { diferencaDias, somarMeses } from './datas'
import { minutosDoTreino } from './estatisticas'

export const ANOS_PARA_TRAS = 2
export const DURACAO_MAX = 600
export const DIAS_RETROATIVOS = 30
export const HORA_ESQUECIDO = '12:00'
export const NOVA = 'nova'

export function caminhoDoEsquecido(data: DataISO, treinoId: string | null): string {
  return `/sessao/${NOVA}/editar?data=${data}${treinoId ? `&treino=${treinoId}` : ''}`
}

export interface Rascunho {
  sessao: Sessao
  series: Serie[]
  data: DataISO
  hora: string
  minutos: number | null
}

export function horaDe(iso: string | null): string {
  if (!iso) return ''
  const d = new Date(iso)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

export function rascunhoDe(sessao: Sessao, series: Serie[]): Rascunho {
  return {
    sessao,
    series,
    data: sessao.data,
    hora: horaDe(sessao.inicio),
    minutos: minutosDoTreino(sessao) || null,
  }
}

export function mudouRascunho(a: Rascunho, b: Rascunho): boolean {
  return JSON.stringify(a) !== JSON.stringify(b)
}

export function dataMaisAntiga(hoje: DataISO, atual: DataISO): DataISO {
  const limite = somarMeses(hoje, -12 * ANOS_PARA_TRAS)
  return atual < limite ? atual : limite
}

export function dataVale(data: DataISO, hoje: DataISO, minima: DataISO): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(data) && data <= hoje && data >= minima
}

export function podeLancar(data: DataISO, hoje: DataISO): boolean {
  const dias = diferencaDias(hoje, data)
  return dias >= 0 && dias <= DIAS_RETROATIVOS
}

function mexeuNoHorario({ sessao, data, hora, minutos }: Rascunho): boolean {
  const antes = rascunhoDe(sessao, [])
  return data !== antes.data || hora !== antes.hora || minutos !== antes.minutos
}

export function horarioVale(r: Rascunho, agora: Date): boolean {
  if (!mexeuNoHorario(r)) return true
  return r.hora !== '' && new Date(`${r.data}T${r.hora}`).getTime() <= agora.getTime()
}

export function sessaoDoRascunho(r: Rascunho): Sessao {
  if (!mexeuNoHorario(r)) return r.sessao
  const inicio = new Date(`${r.data}T${r.hora}`)
  const fim = new Date(inicio.getTime() + (r.minutos ?? 0) * 60_000)
  return { ...r.sessao, data: r.data, inicio: inicio.toISOString(), fim: fim.toISOString() }
}

export function semSeries(r: Rascunho): boolean {
  return !r.series.some((s) => s.feita)
}

export function mudarSerie(series: Serie[], id: string, parcial: Partial<Serie>): Serie[] {
  return series.map((s) => (s.id === id ? { ...s, ...parcial } : s))
}

export interface BlocoCorrecao {
  ordem: number
  nome: string
  grupo: Serie['grupo']
  plano: ExercicioPlano | null
  series: Serie[]
}

export function blocosDoRascunho(series: Serie[], exercicios: ExercicioPlano[]): BlocoCorrecao[] {
  const porOrdem = new Map<number, Serie[]>()
  for (const s of series) {
    porOrdem.set(s.ordemExercicio, [...(porOrdem.get(s.ordemExercicio) ?? []), s])
  }
  return [...porOrdem.entries()]
    .sort(([a], [b]) => a - b)
    .map(([ordem, lista]) => {
      const ordenadas = [...lista].sort((a, b) => a.ordem - b.ordem)
      const [{ nomeExercicio, grupo, exercicioId }] = ordenadas
      const plano = exercicios.find((e) => e.id === exercicioId) ?? null
      return { ordem, nome: nomeExercicio, grupo, plano, series: ordenadas }
    })
}
