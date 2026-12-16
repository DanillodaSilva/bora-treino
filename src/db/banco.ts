import Dexie, { type EntityTable } from 'dexie'
import type { Amigo, MeuCartao } from '@/dominio/amigos'
import type { Juntos } from '@/dominio/juntos'
import type {
  DataISO,
  ExercicioPlano,
  Ficha,
  Foto,
  Id,
  PassosDia,
  Perfil,
  Pesagem,
  Serie,
  Sessao,
  Treino,
} from '@/tipos'
import { invalidarPacotes } from './invalidarPacotes'
import { type Exclusao, marcarAlteracoes, TABELAS_SINCRONIZADAS } from './marcarAlteracoes'

export interface Pacote {
  sessaoId: Id
  versao: string
  series: string
}

export interface EstadoSync {
  chave: 'estado'
  uid: string | null
  ultimoEnvio: string | null
  ultimoRecebimento: string | null
  pendentes: number
  ultimoErro: string | null
  sincronizadoEm?: string | null
  pendenteDesde?: string | null
}

export interface GuardaAmigos {
  chave: 'amigos'
  cartao: MeuCartao | null
  lista: Amigo[]
  em: string
  publicado: string | null
  juntos?: Juntos | null
  semJuntosEm?: DataISO | null
  finais?: Record<string, number[]>
  dispensados?: string[]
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
  exclusoes!: EntityTable<Exclusao, 'id'>
  sync!: EntityTable<EstadoSync, 'chave'>
  passos!: EntityTable<PassosDia, 'data'>
  amigos!: EntityTable<GuardaAmigos, 'chave'>
  fotos!: EntityTable<Foto, 'id'>

  constructor(nome = 'bora-db') {
    super(nome)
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
    this.version(4)
      .stores({
        perfil: 'id, atualizadoEm',
        fichas: 'id, ativa, atualizadoEm',
        treinos: 'id, fichaId, atualizadoEm',
        exercicios: 'id, treinoId, chave, atualizadoEm',
        sessoes: 'id, data, status, treinoId, atualizadoEm',
        series: 'id, sessaoId, chave, [chave+sessaoId], origemId, atualizadoEm',
        pesagens: 'id, data, atualizadoEm',
        exclusoes: 'id, tabela, em',
        sync: 'chave',
      })
      .upgrade(async (tx) => {
        const em = new Date().toISOString()
        for (const nome of TABELAS_SINCRONIZADAS)
          await tx
            .table(nome)
            .toCollection()
            .modify((linha: { atualizadoEm?: string }) => {
              linha.atualizadoEm = em
            })
      })
    this.version(5).stores({ pesagens: 'id, data, atualizadoEm, origemId', passos: 'data' })
    this.version(6).stores({ amigos: 'chave' })
    this.version(7).stores({ fotos: 'id, conta, data, pose' })
    this.use(invalidarPacotes)
    this.use(marcarAlteracoes)
  }
}

export const db = new BancoBora()

export function tabelasSemFotos(banco: BancoBora) {
  return banco.tables.filter((t) => t.name !== banco.fotos.name)
}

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
