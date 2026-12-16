import { tabelasSemFotos, type BancoBora } from '@/db/banco'
import { transacaoSemMarcas } from '@/db/marcarAlteracoes'
import type { Perfil } from '@/tipos'
import { ErroDeRede, type RepositorioNuvem } from './repositorio'
import { estadoInicial, type ResultadoRodada, sincronizar } from './sincronizar'

export type Situacao = 'pronto' | 'abertura' | 'levar' | 'baixar' | 'juntar' | 'outraConta'

export async function vinculado(banco: BancoBora, uid: string): Promise<boolean> {
  return (await banco.sync.get('estado'))?.uid === uid
}

async function vincular(banco: BancoBora, uid: string) {
  await banco.sync.put(estadoInicial(uid))
}

export async function avaliar(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
): Promise<Situacao> {
  const estado = await banco.sync.get('estado')
  if (estado?.uid === uid) return 'pronto'
  const temLocal = (await banco.perfil.count()) > 0
  if (temLocal && estado?.uid) return 'outraConta'
  const temNuvem = await repo.existePerfil(uid)
  if (!temNuvem && !temLocal) {
    await vincular(banco, uid)
    return 'abertura'
  }
  if (!temNuvem) return 'levar'
  return temLocal ? 'juntar' : 'baixar'
}

function exigirSucesso(r: ResultadoRodada) {
  if (r.ok) return
  if (r.erro === 'rede') throw new ErroDeRede()
  throw new Error(r.estado.ultimoErro ?? 'Não deu para sincronizar.')
}

export async function levar(banco: BancoBora, repo: RepositorioNuvem, uid: string) {
  await vincular(banco, uid)
  exigirSucesso(await sincronizar(banco, repo, uid))
}

export async function baixar(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
  aoProgresso?: (fracao: number) => void,
) {
  const total = Math.max(1, await repo.contar(uid))
  await vincular(banco, uid)
  exigirSucesso(
    await sincronizar(banco, repo, uid, {
      aoReceber: (n) => aoProgresso?.(Math.min(1, n / total)),
    }),
  )
}

export async function juntar(banco: BancoBora, repo: RepositorioNuvem, uid: string) {
  const local = await banco.perfil.get('perfil')
  const ativasLocais = new Set(
    (await banco.fichas.toArray()).filter((f) => f.ativa).map((f) => f.id),
  )
  await banco.transaction('rw', banco.perfil, async (tx) => {
    transacaoSemMarcas(tx)
    await banco.perfil.clear()
  })
  try {
    await vincular(banco, uid)
    exigirSucesso(await sincronizar(banco, repo, uid))
  } catch (e) {
    await banco.transaction('rw', banco.perfil, banco.sync, async (tx) => {
      transacaoSemMarcas(tx)
      if (local) await banco.perfil.put(local)
      await banco.sync.delete('estado')
    })
    throw e
  }
  await banco.transaction('rw', banco.perfil, banco.fichas, async () => {
    const daConta = await banco.perfil.get('perfil')
    if (daConta && local) {
      const compras = [...new Set([...(daConta.compras ?? []), ...(local.compras ?? [])])]
      const unidades = { ...(local.unidades ?? {}), ...(daConta.unidades ?? {}) }
      await banco.perfil.put({ ...daConta, compras, unidades } satisfies Perfil)
    } else if (local) {
      await banco.perfil.put(local)
    }
    const ativas = (await banco.fichas.toArray()).filter((f) => f.ativa)
    const daNuvem = ativas.filter((f) => !ativasLocais.has(f.id))
    if (ativas.length > 1 && daNuvem.length)
      for (const f of ativas)
        if (ativasLocais.has(f.id)) await banco.fichas.update(f.id, { ativa: false })
  })
  exigirSucesso(await sincronizar(banco, repo, uid))
}

export async function usarSoDaConta(
  banco: BancoBora,
  repo: RepositorioNuvem,
  uid: string,
  aoProgresso?: (fracao: number) => void,
) {
  await repo.contar(uid)
  await apagarTudoDe(banco)
  await baixar(banco, repo, uid, aoProgresso)
}

export async function apagarTudoDe(banco: BancoBora) {
  const tabelas = tabelasSemFotos(banco)
  await banco.transaction('rw', tabelas, async (tx) => {
    transacaoSemMarcas(tx)
    for (const t of tabelas) await t.clear()
  })
}
