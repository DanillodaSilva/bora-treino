import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db, novoId } from '@/db/banco'
import type { Usuario } from '@/nuvem/conta'
import { excluirConta } from '@/nuvem/excluir'
import { ErroDeRede, MemoriaRepositorio } from '@/nuvem/repositorio'
import { estadoInicial, sincronizar } from '@/nuvem/sincronizar'
import type { Sessao } from '@/tipos'

const USUARIO: Usuario = {
  uid: 'conta-1',
  nome: 'Dan',
  email: 'dan@exemplo.com',
  foto: null,
  provedor: 'email',
}

function sessao(): Sessao {
  return {
    id: novoId(),
    data: '2026-12-11',
    treinoId: null,
    nomeTreino: 'Treino A',
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-12-11T10:00:00.000Z',
    fim: '2026-12-11T11:00:00.000Z',
    sensacao: null,
    notas: null,
  }
}

async function comDados(repo: MemoriaRepositorio) {
  await db.sync.put(estadoInicial(USUARIO.uid))
  await db.sessoes.add(sessao())
  expect((await sincronizar(db, repo, USUARIO.uid)).ok).toBe(true)
  expect(await repo.contar(USUARIO.uid)).toBe(1)
}

beforeEach(async () => {
  await apagarTudo()
})

describe('excluir conta', () => {
  it('reautentica, apaga a nuvem, sai e limpa o celular', async () => {
    const repo = new MemoriaRepositorio()
    await comDados(repo)
    const reautenticar = vi.fn(async () => undefined)
    const sair = vi.fn(async () => undefined)
    await excluirConta(USUARIO, 'segredo123', { repo, reautenticar, sair })
    expect(reautenticar).toHaveBeenCalledWith(USUARIO, 'segredo123')
    expect(await repo.contar(USUARIO.uid)).toBe(0)
    expect(sair).toHaveBeenCalledOnce()
    for (const t of db.tables) expect(await t.count()).toBe(0)
  })

  it('sem internet não apaga nada do celular', async () => {
    const repo = new MemoriaRepositorio()
    await comDados(repo)
    repo.offline = true
    const sair = vi.fn(async () => undefined)
    await expect(
      excluirConta(USUARIO, 'segredo123', { repo, reautenticar: async () => undefined, sair }),
    ).rejects.toBeInstanceOf(ErroDeRede)
    expect(sair).not.toHaveBeenCalled()
    expect(await db.sessoes.count()).toBe(1)
    expect((await db.sync.get('estado'))?.uid).toBe(USUARIO.uid)
  })

  it('senha errada para antes de apagar qualquer coisa', async () => {
    const repo = new MemoriaRepositorio()
    await comDados(repo)
    const erro = Object.assign(new Error('Invalid login credentials'), {
      code: 'invalid_credentials',
    })
    await expect(
      excluirConta(USUARIO, 'errada', {
        repo,
        reautenticar: async () => {
          throw erro
        },
      }),
    ).rejects.toBe(erro)
    expect(await repo.contar(USUARIO.uid)).toBe(1)
    expect(await db.sessoes.count()).toBe(1)
  })
})
