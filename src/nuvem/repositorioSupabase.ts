import type { SupabaseClient } from '@supabase/supabase-js'
import type { TabelaSincronizada } from '@/db/marcarAlteracoes'
import {
  type Cursor,
  type DocumentoNuvem,
  type Envio,
  ErroDeRede,
  type RepositorioNuvem,
} from './repositorio'

interface Linha {
  tabela: TabelaSincronizada
  id: string
  dados: Record<string, unknown> | null
  atualizado_em: string
  excluido: boolean
  servidor_em: string
}

function falha(erro: { message?: string; code?: string } | null): never {
  const mensagem = erro?.message ?? 'Erro desconhecido.'
  if (/fetch|network|Failed to fetch|NetworkError/i.test(mensagem)) throw new ErroDeRede()
  throw new Error(mensagem)
}

async function chamar<T>(acao: () => PromiseLike<T>): Promise<T> {
  try {
    return await acao()
  } catch (e) {
    if (e instanceof TypeError) throw new ErroDeRede()
    throw e
  }
}

export class SupabaseRepositorio implements RepositorioNuvem {
  private readonly cliente: SupabaseClient

  constructor(cliente: SupabaseClient) {
    this.cliente = cliente
  }

  async enviarLote(uid: string, itens: readonly Envio[]): Promise<void> {
    const linhas = itens.map((i) => ({
      uid,
      tabela: i.tabela,
      id: i.id,
      dados: i.dados,
      atualizado_em: i.atualizadoEm,
      excluido: i.excluido,
    }))
    const { error } = await chamar(() =>
      this.cliente.from('registros').upsert(linhas, { onConflict: 'uid,tabela,id' }),
    )
    if (error) falha(error)
  }

  async receberDesde(
    uid: string,
    desde: string | null,
    apos: Cursor | null,
    limite: number,
  ): Promise<DocumentoNuvem[]> {
    let consulta = this.cliente
      .from('registros')
      .select('tabela,id,dados,atualizado_em,excluido,servidor_em')
      .eq('uid', uid)
    if (desde) consulta = consulta.gte('servidor_em', desde)
    if (apos) {
      const em = `"${apos.servidorEm}"`
      const tabela = `"${apos.tabela}"`
      consulta = consulta.or(
        `servidor_em.gt.${em},and(servidor_em.eq.${em},tabela.gt.${tabela}),and(servidor_em.eq.${em},tabela.eq.${tabela},id.gt."${apos.id}")`,
      )
    }
    const { data, error } = await chamar(() =>
      consulta.order('servidor_em').order('tabela').order('id').limit(limite),
    )
    if (error) falha(error)
    return ((data ?? []) as Linha[]).map((l) => ({
      tabela: l.tabela,
      id: l.id,
      dados: l.dados,
      atualizadoEm: l.atualizado_em,
      excluido: l.excluido,
      servidorEm: l.servidor_em,
    }))
  }

  async existePerfil(uid: string): Promise<boolean> {
    const { count, error } = await chamar(() =>
      this.cliente
        .from('registros')
        .select('id', { count: 'exact', head: true })
        .eq('uid', uid)
        .eq('tabela', 'perfil')
        .eq('excluido', false),
    )
    if (error) falha(error)
    return (count ?? 0) > 0
  }

  async perfilDaNuvem(uid: string): Promise<Record<string, unknown> | null> {
    const { data, error } = await chamar(() =>
      this.cliente
        .from('registros')
        .select('dados')
        .eq('uid', uid)
        .eq('tabela', 'perfil')
        .eq('id', 'perfil')
        .eq('excluido', false)
        .maybeSingle(),
    )
    if (error) falha(error)
    return (data as { dados: Record<string, unknown> | null } | null)?.dados ?? null
  }

  async contar(uid: string): Promise<number> {
    const { count, error } = await chamar(() =>
      this.cliente.from('registros').select('id', { count: 'exact', head: true }).eq('uid', uid),
    )
    if (error) falha(error)
    return count ?? 0
  }

  async apagarTudo(): Promise<void> {
    const { error } = await chamar(() => this.cliente.rpc('excluir_conta'))
    if (error) falha(error)
  }
}
