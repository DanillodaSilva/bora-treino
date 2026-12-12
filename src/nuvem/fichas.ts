import type { SupabaseClient } from '@supabase/supabase-js'
import type { FichaCompartilhada } from '@/dominio/fichaCompartilhada'
import { ErroDeRede } from './repositorio'
import { supabase } from './supabase'

type CodigoErro = 'rede' | 'limite' | 'inexistente' | 'grande' | 'outro'

export class ErroFichas extends Error {
  readonly codigo: CodigoErro

  constructor(codigo: CodigoErro) {
    super(codigo)
    this.name = 'ErroFichas'
    this.codigo = codigo
  }
}

const MENSAGENS: Record<CodigoErro, string> = {
  rede: 'Sem internet. Tente de novo quando conectar.',
  limite: 'Você já tem 20 links valendo. Cada um vence em 30 dias.',
  inexistente: 'Esse código não vale mais. Peça um novo para quem mandou.',
  grande: 'Essa ficha é grande demais para mandar.',
  outro: 'Não deu agora. Tente de novo.',
}

export function mensagemFichas(erro: unknown): string {
  return MENSAGENS[erro instanceof ErroFichas ? erro.codigo : 'outro']
}

export interface NuvemFichas {
  enviar(ficha: FichaCompartilhada): Promise<string>
  abrir(codigo: string): Promise<unknown>
  apagar(codigo: string): Promise<void>
}

const LIMITE_DO_BANCO = '23514'

function paraErro(erro: unknown): ErroFichas {
  if (erro instanceof ErroFichas) return erro
  const { message, code } = (erro ?? {}) as { message?: unknown; code?: unknown }
  const mensagem = String(message ?? '')
  if (erro instanceof TypeError || erro instanceof ErroDeRede || /fetch|network/i.test(mensagem))
    return new ErroFichas('rede')
  if (code === LIMITE_DO_BANCO) return new ErroFichas('grande')
  if (mensagem === 'limite' || mensagem === 'inexistente') return new ErroFichas(mensagem)
  return new ErroFichas('outro')
}

export class SupabaseFichas implements NuvemFichas {
  private readonly cliente: SupabaseClient

  constructor(cliente: SupabaseClient) {
    this.cliente = cliente
  }

  private async chamar<T>(funcao: string, valores: Record<string, unknown>): Promise<T> {
    try {
      const { data, error } = await this.cliente.rpc(`ficha_${funcao}`, valores)
      if (error) throw paraErro(error)
      return data as T
    } catch (e) {
      throw paraErro(e)
    }
  }

  enviar(ficha: FichaCompartilhada) {
    return this.chamar<string>('enviar', { p_ficha: ficha })
  }

  abrir(codigo: string) {
    return this.chamar<unknown>('abrir', { p_codigo: codigo })
  }

  async apagar(codigo: string) {
    await this.chamar('apagar', { p_codigo: codigo })
  }
}

let atual: NuvemFichas | null = null

export function nuvemFichas(): NuvemFichas {
  atual ??= new SupabaseFichas(supabase())
  return atual
}

export function simularFichas(falsa: NuvemFichas | null): void {
  atual = falsa
}
