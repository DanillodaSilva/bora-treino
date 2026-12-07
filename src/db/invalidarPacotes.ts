import type {
  DBCore,
  DBCoreDeleteRangeRequest,
  DBCoreDeleteRequest,
  DBCoreTable,
  Middleware,
} from 'dexie'

const SERIES = 'series'
const PACOTES = 'pacotes'
const QUALQUER = 3

function juntar(ids: Set<string>, lista: readonly unknown[]) {
  for (const valor of lista) {
    const id = (valor as { sessaoId?: unknown } | undefined)?.sessaoId
    if (typeof id === 'string') ids.add(id)
  }
}

function sessoesAfetadas(
  tabela: DBCoreTable,
  req: DBCoreDeleteRequest | DBCoreDeleteRangeRequest,
): Promise<Set<string>> {
  const ids = new Set<string>()
  const busca =
    req.type === 'delete'
      ? tabela.getMany({ trans: req.trans, keys: req.keys })
      : tabela
          .query({
            trans: req.trans,
            values: true,
            query: { index: tabela.schema.primaryKey, range: req.range },
          })
          .then(({ result }) => result)
  return busca.then((lista) => {
    juntar(ids, lista)
    return ids
  })
}

export const invalidarPacotes: Middleware<DBCore> = {
  stack: 'dbcore',
  name: 'invalidarPacotes',
  create(down) {
    return {
      ...down,
      transaction(stores, mode, opcoes) {
        const escopo =
          mode === 'readwrite' && stores.includes(SERIES) && !stores.includes(PACOTES)
            ? [...stores, PACOTES]
            : stores
        return down.transaction(escopo, mode, opcoes)
      },
      table(nome) {
        const tabela = down.table(nome)
        if (nome !== SERIES) return tabela
        return {
          ...tabela,
          mutate(req) {
            const pacotes = down.table(PACOTES)
            if (req.type === 'deleteRange' && req.range.type === QUALQUER)
              return pacotes
                .mutate({ type: 'deleteRange', trans: req.trans, range: req.range })
                .then(() => tabela.mutate(req))
            if (req.type === 'add' || req.type === 'put') {
              const ids = new Set<string>()
              juntar(ids, req.values)
              return tabela
                .mutate(req)
                .then((resultado) =>
                  ids.size
                    ? pacotes
                        .mutate({ type: 'delete', trans: req.trans, keys: [...ids] })
                        .then(() => resultado)
                    : resultado,
                )
            }
            return sessoesAfetadas(tabela, req).then((ids) =>
              tabela
                .mutate(req)
                .then((resultado) =>
                  ids.size
                    ? pacotes
                        .mutate({ type: 'delete', trans: req.trans, keys: [...ids] })
                        .then(() => resultado)
                    : resultado,
                ),
            )
          },
        }
      },
    }
  },
}
