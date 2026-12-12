import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { atualizarAmigos, entrarEmAmigos, publicarCartao } from '@/app/useAmigos'
import { apagarTudo, exportarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { hojeISO } from '@/dominio/datas'
import { simularAmigos } from '@/nuvem/amigos'
import { AmigosFalsos } from '@/nuvem/amigosFalsos'
import { useConta } from '@/nuvem/conta'
import type { Perfil, Sessao } from '@/tipos'

const entrarComo = (uid: string | null) =>
  useConta.setState({ estado: 'dentro', usuario: uid ? { uid } : null } as never)
const guardado = () => db.amigos.get('amigos')
let nuvem: AmigosFalsos

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put({
    id: 'perfil',
    nome: 'Dani',
    nomeMascote: 'Capi',
    diasPorSemana: 3,
    criadoEm: '2026-12-01T10:00:00.000Z',
  } as Perfil)
  entrarComo('conta-1')
  nuvem = new AmigosFalsos('lista')
  simularAmigos(nuvem)
})

afterEach(() => {
  simularAmigos(null)
  entrarComo(null)
})

describe('useAmigos', () => {
  it('não manda nada antes de a pessoa entrar em Amigos', async () => {
    nuvem.cartao = null
    await atualizarAmigos()
    await publicarCartao()
    expect(nuvem.publicados).toEqual([])
    expect((await guardado())?.lista).toEqual([])
  })

  it('entra e publica só o cartão', async () => {
    nuvem.cartao = null
    await entrarEmAmigos(' Dani ', false)
    expect((await guardado())?.cartao).toMatchObject({ apelido: 'Dani', mostraHoje: false })
    expect(nuvem.publicados).toHaveLength(1)
    expect(nuvem.publicados[0]).toMatchObject({ capi: 'Capi', estagio: 0, meta: 3, dias: [] })
  })

  it('só publica de novo quando algo muda', async () => {
    await atualizarAmigos()
    await publicarCartao()
    await publicarCartao()
    await atualizarAmigos()
    await publicarCartao()
    expect(nuvem.publicados).toHaveLength(1)
    await db.sessoes.put({ id: 's1', data: hojeISO(), status: 'concluida' } as Sessao)
    await publicarCartao()
    expect(nuvem.publicados).toHaveLength(2)
    expect(nuvem.publicados[1].dias).toEqual([hojeISO()])
  })

  it('sem internet mantém a última lista', async () => {
    await atualizarAmigos()
    nuvem.offline = true
    await expect(atualizarAmigos()).rejects.toMatchObject({ codigo: 'rede' })
    expect((await guardado())?.lista).toHaveLength(6)
  })

  it('não guarda a lista se a conta trocar no meio', async () => {
    const espera = atualizarAmigos()
    entrarComo('conta-2')
    await espera
    expect(await guardado()).toBeUndefined()
  })

  it('os amigos ficam fora do backup e somem ao apagar tudo', async () => {
    await atualizarAmigos()
    expect(JSON.stringify(await exportarBackup())).not.toContain('Juliana')
    await apagarTudo()
    expect(await guardado()).toBeUndefined()
  })
})
