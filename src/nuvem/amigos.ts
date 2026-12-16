import type { SupabaseClient } from '@supabase/supabase-js'
import {
  type Amigo,
  type CartaoPublico,
  type Convite,
  IDADE_MINIMA,
  type MeuCartao,
  type Motivo,
  type Situacao,
  visualConhecido,
} from '@/dominio/amigos'
import type { Combinado, Desafio, Juntos, NovoCombinado } from '@/dominio/juntos'
import type { DataISO } from '@/tipos'
import { ErroDeRede } from './repositorio'
import { supabase } from './supabase'

export type CodigoErro =
  | 'rede'
  | 'idade'
  | 'limite'
  | 'inexistente'
  | 'repetido'
  | 'tarde'
  | 'sem_cartao'
  | 'sem_juntos'
  | 'outro'

export class ErroAmigos extends Error {
  readonly codigo: CodigoErro

  constructor(codigo: CodigoErro) {
    super(codigo)
    this.name = 'ErroAmigos'
    this.codigo = codigo
  }
}

const MENSAGENS: Record<CodigoErro, string> = {
  rede: 'Sem internet. Tente de novo quando conectar.',
  idade: `Amigos é para quem tem ${IDADE_MINIMA} anos ou mais.`,
  limite: 'Vocês chegaram ao limite de amigos ou pedidos.',
  inexistente: 'Esse código não existe mais. Peça um novo.',
  repetido: 'Vocês já têm um pedido desses.',
  tarde: 'Já passou da hora.',
  sem_cartao: 'Entre em Amigos primeiro.',
  sem_juntos: 'Não deu agora. Tente de novo.',
  outro: 'Não deu agora. Tente de novo.',
}

export function mensagemAmigos(erro: unknown): string {
  return MENSAGENS[erro instanceof ErroAmigos ? erro.codigo : 'outro']
}

const DO_DESAFIO: Partial<Record<CodigoErro, string>> = {
  limite: 'São até 3 desafios por pessoa.',
  inexistente: 'Esse desafio não está mais de pé.',
  repetido: 'Vocês já têm um desafio aberto.',
  tarde: 'Esse desafio já ia começar. Mande outro.',
}

const DO_COMBINADO: Partial<Record<CodigoErro, string>> = {
  limite: 'São até 5 treinos combinados por pessoa.',
  inexistente: 'Esse treino não está mais de pé.',
  repetido: 'Vocês já combinaram nesse dia.',
  tarde: 'Esse horário já passou.',
}

export function mensagemJuntos(erro: unknown, sobre: 'desafio' | 'combinado'): string {
  const textos = sobre === 'desafio' ? DO_DESAFIO : DO_COMBINADO
  return (erro instanceof ErroAmigos && textos[erro.codigo]) || mensagemAmigos(erro)
}

export interface Bloqueado {
  uid: string
  apelido: string
}

export interface NuvemAmigos {
  entrar(apelido: string, mostraHoje: boolean): Promise<void>
  sair(): Promise<void>
  meuCartao(): Promise<MeuCartao | null>
  trocarCodigo(): Promise<string>
  publicar(cartao: CartaoPublico): Promise<void>
  lista(hoje: DataISO): Promise<Amigo[]>
  convite(codigo: string): Promise<Convite | null>
  pedir(codigo: string): Promise<Situacao>
  aceitar(uid: string): Promise<void>
  remover(uid: string): Promise<void>
  bloquear(uid: string): Promise<void>
  desbloquear(uid: string): Promise<void>
  bloqueados(): Promise<Bloqueado[]>
  denunciar(uid: string, motivo: Motivo): Promise<void>
  juntos(hoje: DataISO): Promise<Juntos>
  desafiar(uid: string, semanas: number, hoje: DataISO): Promise<void>
  responderDesafio(id: string, aceita: boolean): Promise<void>
  sairDoDesafio(id: string): Promise<void>
  combinar(uid: string, novo: NovoCombinado, hoje: DataISO): Promise<void>
  responderCombinado(id: string, aceita: boolean): Promise<void>
  cancelarCombinado(id: string): Promise<void>
}

interface LinhaPessoa {
  apelido: string
  capi: string
  estagio: number
  visual: unknown
}

interface LinhaAmigo extends LinhaPessoa {
  uid: string
  situacao: Situacao
  meta: number | null
  dias: number | null
  treinou_hoje: boolean | null
  semanas: number | null
}

interface LinhaDesafio {
  id: string
  uid: string
  pediu: string
  semanas: number
  inicio: DataISO
  aceito: boolean
  minha_meta: number | null
  meta_amigo: number | null
  meus_dias: number[] | null
  dias_amigo: number[] | null
}

interface LinhaCombinado {
  id: string
  uid: string
  pediu: string
  data: DataISO
  hora: string
  onde: string | null
  aceito: boolean
  os_dois_treinaram: boolean
}

const CONHECIDOS: CodigoErro[] = [
  'idade',
  'limite',
  'inexistente',
  'repetido',
  'tarde',
  'sem_cartao',
]
const FUNCAO_NAO_EXISTE = 'PGRST202'

function paraErro(erro: unknown): ErroAmigos {
  if (erro instanceof ErroAmigos) return erro
  if ((erro as { code?: unknown } | null)?.code === FUNCAO_NAO_EXISTE)
    return new ErroAmigos('sem_juntos')
  const mensagem = String((erro as { message?: unknown } | null)?.message ?? '')
  if (erro instanceof TypeError || erro instanceof ErroDeRede || /fetch|network/i.test(mensagem))
    return new ErroAmigos('rede')
  return new ErroAmigos(CONHECIDOS.find((c) => c === mensagem) ?? 'outro')
}

const paraPessoa = (l: LinhaPessoa) => ({
  apelido: l.apelido,
  capi: l.capi,
  estagio: l.estagio,
  visual: visualConhecido(l.visual),
})

const paraDesafio = (l: LinhaDesafio): Desafio => ({
  id: l.id,
  uid: l.uid,
  meu: l.pediu !== l.uid,
  semanas: l.semanas,
  inicio: l.inicio,
  aceito: l.aceito,
  minhaMeta: l.minha_meta,
  metaAmigo: l.meta_amigo,
  meusDias: l.meus_dias ?? [],
  diasAmigo: l.dias_amigo ?? [],
})

const paraCombinado = (l: LinhaCombinado): Combinado => ({
  id: l.id,
  uid: l.uid,
  meu: l.pediu !== l.uid,
  data: l.data,
  hora: l.hora,
  onde: l.onde,
  aceito: l.aceito,
  osDoisTreinaram: l.os_dois_treinaram,
})

export class SupabaseAmigos implements NuvemAmigos {
  private readonly cliente: SupabaseClient

  constructor(cliente: SupabaseClient) {
    this.cliente = cliente
  }

  private chamar<T>(funcao: string, valores?: Record<string, unknown>): Promise<T> {
    return this.rpc(`amigos_${funcao}`, valores)
  }

  private async rpc<T>(funcao: string, valores?: Record<string, unknown>): Promise<T> {
    try {
      const { data, error } = await this.cliente.rpc(funcao, valores)
      if (error) throw paraErro(error)
      return data as T
    } catch (e) {
      throw paraErro(e)
    }
  }

  async entrar(apelido: string, mostraHoje: boolean) {
    await this.chamar('entrar', { p_apelido: apelido.trim(), p_mostra_hoje: mostraHoje })
  }

  async sair() {
    await this.chamar('sair')
  }

  async meuCartao() {
    type Linha = { apelido: string; codigo: string; mostra_hoje: boolean }
    const [l] = await this.chamar<Linha[]>('meu_cartao')
    return l ? { apelido: l.apelido, codigo: l.codigo, mostraHoje: l.mostra_hoje } : null
  }

  trocarCodigo() {
    return this.chamar<string>('trocar_codigo')
  }

  async publicar(c: CartaoPublico) {
    await this.chamar('publicar', {
      p_capi: c.capi,
      p_estagio: c.estagio,
      p_visual: c.visual,
      p_meta: c.meta,
      p_semanas: c.semanas,
      p_semanas_ate: c.semanasAte,
      p_dias: c.dias,
    })
  }

  async lista(hoje: DataISO) {
    const linhas = await this.chamar<LinhaAmigo[]>('lista', { p_hoje: hoje })
    return linhas.map((l) => ({
      ...paraPessoa(l),
      uid: l.uid,
      situacao: l.situacao,
      meta: l.meta,
      dias: l.dias,
      treinouHoje: l.treinou_hoje,
      semanas: l.semanas,
    }))
  }

  async convite(codigo: string) {
    type Linha = LinhaPessoa & { situacao: Convite['situacao'] }
    const [l] = await this.chamar<Linha[]>('convite', { p_codigo: codigo })
    return l ? { ...paraPessoa(l), situacao: l.situacao } : null
  }

  pedir(codigo: string) {
    return this.chamar<Situacao>('pedir', { p_codigo: codigo })
  }

  async aceitar(uid: string) {
    await this.chamar('aceitar', { p_uid: uid })
  }

  async remover(uid: string) {
    await this.chamar('remover', { p_uid: uid })
  }

  async bloquear(uid: string) {
    await this.chamar('bloquear', { p_uid: uid })
  }

  async desbloquear(uid: string) {
    await this.chamar('desbloquear', { p_uid: uid })
  }

  bloqueados() {
    return this.chamar<Bloqueado[]>('lista_bloqueados')
  }

  async denunciar(uid: string, motivo: Motivo) {
    await this.chamar('denunciar', { p_uid: uid, p_motivo: motivo })
  }

  async juntos(hoje: DataISO) {
    const r = await this.rpc<{ desafios: LinhaDesafio[]; combinados: LinhaCombinado[] }>(
      'juntos_lista',
      { p_hoje: hoje },
    )
    return {
      desafios: r.desafios.map(paraDesafio),
      combinados: r.combinados.map(paraCombinado),
    }
  }

  async desafiar(uid: string, semanas: number, hoje: DataISO) {
    await this.rpc('juntos_desafiar', { p_uid: uid, p_semanas: semanas, p_hoje: hoje })
  }

  async responderDesafio(id: string, aceita: boolean) {
    await this.rpc('juntos_responder_desafio', { p_id: id, p_aceita: aceita })
  }

  async sairDoDesafio(id: string) {
    await this.rpc('juntos_sair_do_desafio', { p_id: id })
  }

  async combinar(uid: string, { data, hora, onde }: NovoCombinado, hoje: DataISO) {
    await this.rpc('juntos_combinar', {
      p_uid: uid,
      p_data: data,
      p_hora: hora,
      p_onde: onde,
      p_hoje: hoje,
    })
  }

  async responderCombinado(id: string, aceita: boolean) {
    await this.rpc('juntos_responder_combinado', { p_id: id, p_aceita: aceita })
  }

  async cancelarCombinado(id: string) {
    await this.rpc('juntos_cancelar_combinado', { p_id: id })
  }
}

let atual: NuvemAmigos | null = null

export function nuvemAmigos(): NuvemAmigos {
  atual ??= new SupabaseAmigos(supabase())
  return atual
}

export function simularAmigos(falsa: NuvemAmigos | null): void {
  atual = falsa
}
