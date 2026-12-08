import Dexie, { type EntityTable } from 'dexie'
import type { ExercicioPlano, Ficha, Id, Perfil, Pesagem, Serie, Sessao, Treino } from '@/tipos'
import { invalidarPacotes } from './invalidarPacotes'

export interface Pacote {
  sessaoId: Id
  versao: string
  series: string
}

export class BancoBora extends Dexie {
  perfil!: EntityTable<Perfil, 'id'>
  fichas!: EntityTable<Ficha, 'id'>
  treinos!: EntityTable<Treino, 'id'>
  exercicios!: EntityTable<ExercicioPlano, 'id'>
  sessoes!: EntityTable<Sessao, 'id'>
  series!: EntityTable<Serie, 'id'>
  pesagens!: EntityTable<Pesagem, 'id'>
  pacotes!: EntityTable<Pacote, 'sessaoId'>

  constructor() {
    super('bora-db')
    this.version(1).stores({
      perfil: 'id',
      fichas: 'id, ativa',
      treinos: 'id, fichaId',
      exercicios: 'id, treinoId, chave',
      sessoes: 'id, data, status, treinoId',
      series: 'id, sessaoId, chave, [chave+sessaoId]',
      pesagens: 'id, data',
    })
    this.version(2).stores({ pacotes: 'sessaoId' })
    this.version(3).stores({ series: 'id, sessaoId, chave, [chave+sessaoId], origemId' })
    this.use(invalidarPacotes)
  }
}

export const db = new BancoBora()

export function novoId(): string {
  return crypto.randomUUID()
}

export async function pedirPersistencia(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}
