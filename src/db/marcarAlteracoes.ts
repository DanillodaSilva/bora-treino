import type {
  DBCore,
  DBCoreDeleteRangeRequest,
  DBCoreDeleteRequest,
  DBCoreMutateRequest,
  DBCorePutRequest,
  DBCoreTable,
  DBCoreTransaction,
  Middleware,
  Transaction,
} from 'dexie'
import { agora } from '@/dominio/datas'

export const TABELAS_SINCRONIZADAS = [
  'perfil',
  'fichas',
  'treinos',
  'exercicios',
  'sessoes',
  'series',
  'pesagens',
] as const

export type TabelaSincronizada = (typeof TABELAS_SINCRONIZADAS)[number]

export interface Exclusao {
  id: string
  tabela: TabelaSincronizada
  em: string
}

const EXCLUSOES = 'exclusoes'
const ouvintes = new Set<() => void>()

export function ouvirAlteracoes(ouvinte: () => void): () => void {
  ouvintes.add(ouvinte)
  return () => ouvintes.delete(ouvinte)
}

function avisar<T>(resultado: T): T {
  for (const ouvinte of ouvintes) ouvinte()
  return resultado
}
const sincronizadas = new Set<string>(TABELAS_SINCRONIZADAS)
const semMarcas = new WeakSet<object>()

export function transacaoSemMarcas(tx: Transaction): void {
  semMarcas.add(tx.idbtrans as unknown as object)
}

function marcada(trans: DBCoreTransaction): boolean {
  return semMarcas.has(trans as unknown as object)
}

function carimbar(valor: unknown, em: string): unknown {
  return valor && typeof valor === 'object' ? { ...valor, atualizadoEm: em } : valor
}

function carimbarPut(req: DBCorePutRequest, em: string): DBCorePutRequest {
  const novo: DBCorePutRequest = { ...req, values: req.values.map((v) => carimbar(v, em)) }
  if (req.changeSpec) novo.changeSpec = { ...req.changeSpec, atualizadoEm: em }
  if (req.updates)
    novo.updates = {
      keys: req.updates.keys,
      changeSpecs: req.updates.changeSpecs.map((c) => ({ ...c, atualizadoEm: em })),
    }
  return novo
}

function idsDosValores(tabela: DBCoreTable, valores: readonly unknown[]): string[] {
  const caminho = tabela.schema.primaryKey.keyPath
  if (typeof caminho !== 'string') return []
  return valores
    .map((v) => (v as Record<string, unknown> | undefined)?.[caminho])
    .filter((id): id is string => typeof id === 'string')
}

function idsApagados(
  tabela: DBCoreTable,
  req: DBCoreDeleteRequest | DBCoreDeleteRangeRequest,
): Promise<string[]> {
  if (req.type === 'delete')
    return Promise.resolve(req.keys.filter((k): k is string => typeof k === 'string'))
  return tabela
    .query({
      trans: req.trans,
      values: false,
      query: { index: tabela.schema.primaryKey, range: req.range },
    })
    .then(({ result }) => result.filter((k): k is string => typeof k === 'string'))
}

export const marcarAlteracoes: Middleware<DBCore> = {
  stack: 'dbcore',
  name: 'marcarAlteracoes',
  create(down) {
    return {
      ...down,
      transaction(stores, mode, opcoes) {
        const escopo =
          mode === 'readwrite' &&
          !stores.includes(EXCLUSOES) &&
          stores.some((s) => sincronizadas.has(s))
            ? [...stores, EXCLUSOES]
            : stores
        return down.transaction(escopo, mode, opcoes)
      },
      table(nome) {
        const tabela = down.table(nome)
        if (!sincronizadas.has(nome)) return tabela
        const exclusoes = () => down.table(EXCLUSOES)
        return {
          ...tabela,
          mutate(req: DBCoreMutateRequest) {
            if (marcada(req.trans)) return tabela.mutate(req)
            const em = agora().toISOString()
            if (req.type === 'add' || req.type === 'put') {
              const final =
                req.type === 'put'
                  ? carimbarPut(req, em)
                  : {
                      ...req,
                      values: req.values.map((v) => carimbar(v, em)),
                    }
              const ids = idsDosValores(tabela, req.values)
              return tabela
                .mutate(final)
                .then((resultado) =>
                  ids.length
                    ? exclusoes()
                        .mutate({ type: 'delete', trans: req.trans, keys: ids })
                        .then(() => resultado)
                    : resultado,
                )
                .then(avisar)
            }
            return idsApagados(tabela, req)
              .then((ids) =>
                tabela.mutate(req).then((resultado) =>
                  ids.length
                    ? exclusoes()
                        .mutate({
                          type: 'put',
                          trans: req.trans,
                          values: ids.map((id) => ({ id, tabela: nome, em })),
                        })
                        .then(() => resultado)
                    : resultado,
                ),
              )
              .then(avisar)
          },
        }
      },
    }
  },
}
