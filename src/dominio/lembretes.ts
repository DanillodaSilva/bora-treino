import { soCardio, type DadosSoCardio } from '@/dominio/cardio'
import { diaSemana, paraISO } from '@/dominio/datas'
import { criarAgenda, treinosDoDia } from '@/dominio/plano'
import type { DataISO, DiaSemana, Sessao, Treino, TrocaDeDia } from '@/tipos'

export const ID_PRIMEIRO_LEMBRETE = 1000
export const ID_ULTIMO_LEMBRETE = 1099
export const JANELA_DIAS = 14
export const HORA_PADRAO = '18:00'

export interface Lembrete {
  id: number
  em: Date
  titulo: string
  corpo: string
}

export interface EntradaLembretes {
  hora: string
  dias: DiaSemana[]
  treinos: (Pick<Treino, 'letra' | 'nome' | 'dias' | 'ordem'> & Partial<Pick<Treino, 'id'>>)[]
  trocas?: TrocaDeDia[]
  sessoes: (Pick<Sessao, 'data' | 'status'> & DadosSoCardio)[]
  nome: string
  nomeCapi: string
  agora: Date
}

export const IDS_LEMBRETES: number[] = Array.from(
  { length: ID_ULTIMO_LEMBRETE - ID_PRIMEIRO_LEMBRETE + 1 },
  (_, i) => ID_PRIMEIRO_LEMBRETE + i,
)

export function lerHora(hora: string): { h: number; m: number } {
  const [h, m] = hora.split(':').map(Number)
  const valida = Number.isInteger(h) && Number.isInteger(m) && h >= 0 && h < 24 && m >= 0 && m < 60
  return valida ? { h, m } : { h: 18, m: 0 }
}

export function diasDaFicha(treinos: Pick<Treino, 'dias'>[]): DiaSemana[] {
  return [...new Set(treinos.flatMap((t) => t.dias))].sort((a, b) => a - b)
}

function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? ''
}

export function textoDoLembrete(
  treino: Pick<Treino, 'letra' | 'nome'> | null,
  nome: string,
  nomeCapi: string,
): { titulo: string; corpo: string } {
  const quem = primeiroNome(nome)
  const titulo = quem ? `Bora, ${quem}?` : 'Bora treinar?'
  const capi = nomeCapi.trim() || 'Capi'
  const dia = treino
    ? `Hoje é dia de Treino ${treino.letra} · ${treino.nome}.`
    : 'Hoje é dia de treinar.'
  return { titulo, corpo: `${dia} A ${capi} tá te esperando.` }
}

export function agendaDeLembretes(e: EntradaLembretes): Lembrete[] {
  const { h, m } = lerHora(e.hora)
  const marcados = new Set(e.dias)
  const hojeISO: DataISO = paraISO(e.agora)
  const ocupadoHoje = e.sessoes.some((s) => s.data === hojeISO && !soCardio(s))
  const agenda = criarAgenda(e.treinos, e.trocas)
  const lista: Lembrete[] = []
  for (let i = 0; i < JANELA_DIAS; i++) {
    const em = new Date(e.agora.getFullYear(), e.agora.getMonth(), e.agora.getDate() + i, h, m)
    const dia = diaSemana(em)
    const doDia = agenda(paraISO(em))
    const veio = doDia.some((x) => x.troca)
    const saiu = !doDia.length && treinosDoDia(e.treinos, dia).length > 0
    if (!veio && (saiu || !marcados.has(dia))) continue
    if (i === 0 && (ocupadoHoje || em.getTime() <= e.agora.getTime())) continue
    const { titulo, corpo } = textoDoLembrete(doDia[0]?.treino ?? null, e.nome, e.nomeCapi)
    lista.push({ id: ID_PRIMEIRO_LEMBRETE + lista.length, em, titulo, corpo })
  }
  return lista
}
