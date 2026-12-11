import type { TabelaSincronizada } from '@/db/marcarAlteracoes'

export interface Envio {
  tabela: TabelaSincronizada
  id: string
  dados: Record<string, unknown> | null
  atualizadoEm: string
  excluido: boolean
}

export interface DocumentoNuvem extends Envio {
  servidorEm: string
}

export interface Cursor {
  servidorEm: string
  tabela: string
  id: string
}

export function depoisDe(doc: Cursor, cursor: Cursor): boolean {
  if (doc.servidorEm !== cursor.servidorEm) return doc.servidorEm > cursor.servidorEm
  if (doc.tabela !== cursor.tabela) return doc.tabela > cursor.tabela
  return doc.id > cursor.id
}

export interface RepositorioNuvem {
  enviarLote(uid: string, itens: readonly Envio[]): Promise<void>
  receberDesde(
    uid: string,
    desde: string | null,
    apos: Cursor | null,
    limite: number,
  ): Promise<DocumentoNuvem[]>
  existePerfil(uid: string): Promise<boolean>
  perfilDaNuvem(uid: string): Promise<Record<string, unknown> | null>
  contar(uid: string): Promise<number>
  apagarTudo(uid: string): Promise<void>
}

export class ErroDeRede extends Error {
  constructor(mensagem = 'Sem internet.') {
    super(mensagem)
    this.name = 'ErroDeRede'
  }
}

export class MemoriaRepositorio implements RepositorioNuvem {
  readonly docs = new Map<string, DocumentoNuvem & { uid: string }>()
  offline = false
  envios = 0
  private relogio: number

  constructor(inicio = Date.parse('2026-01-01T00:00:00.000Z')) {
    this.relogio = inicio
  }

  private agora(): string {
    this.relogio += 1
    return new Date(this.relogio).toISOString()
  }

  private conferirRede() {
    if (this.offline) throw new ErroDeRede()
  }

  async enviarLote(uid: string, itens: readonly Envio[]): Promise<void> {
    this.conferirRede()
    this.envios += 1
    const servidorEm = this.agora()
    for (const item of itens) {
      const chave = `${uid}|${item.tabela}|${item.id}`
      const atual = this.docs.get(chave)
      if (atual && atual.atualizadoEm > item.atualizadoEm) continue
      this.docs.set(chave, { ...structuredClone(item), uid, servidorEm })
    }
  }

  async receberDesde(
    uid: string,
    desde: string | null,
    apos: Cursor | null,
    limite: number,
  ): Promise<DocumentoNuvem[]> {
    this.conferirRede()
    return [...this.docs.values()]
      .filter(
        (d) =>
          d.uid === uid &&
          (desde === null || d.servidorEm >= desde) &&
          (apos === null || depoisDe(d, apos)),
      )
      .sort((a, b) => (depoisDe(a, b) ? 1 : depoisDe(b, a) ? -1 : 0))
      .slice(0, limite)
      .map((d) => {
        const doc: DocumentoNuvem & { uid?: string } = structuredClone(d)
        delete doc.uid
        return doc
      })
  }

  async existePerfil(uid: string): Promise<boolean> {
    this.conferirRede()
    const doc = this.docs.get(`${uid}|perfil|perfil`)
    return Boolean(doc && !doc.excluido)
  }

  async perfilDaNuvem(uid: string): Promise<Record<string, unknown> | null> {
    this.conferirRede()
    const doc = this.docs.get(`${uid}|perfil|perfil`)
    return doc && !doc.excluido && doc.dados ? structuredClone(doc.dados) : null
  }

  async contar(uid: string): Promise<number> {
    this.conferirRede()
    return [...this.docs.values()].filter((d) => d.uid === uid).length
  }

  async apagarTudo(uid: string): Promise<void> {
    this.conferirRede()
    for (const [chave, doc] of this.docs) if (doc.uid === uid) this.docs.delete(chave)
  }
}
