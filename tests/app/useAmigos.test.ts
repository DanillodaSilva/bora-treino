import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { atualizarAmigos, entrarEmAmigos, publicarCartao } from '@/app/useAmigos'
import { apagarTudo, exportarBackup } from '@/db/backup'
import { db } from '@/db/banco'
import { hojeISO, inicioSemana, somarDias } from '@/dominio/datas'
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

describe('juntos', () => {
  const perfil = () => db.perfil.get('perfil')
  const treinar = (...dias: string[]) =>
    db.sessoes.bulkPut(
      dias.map((data) => ({ id: data, data, status: 'concluida' }) as unknown as Sessao),
    )
  const trocarPara = (cenario: ConstructorParameters<typeof AmigosFalsos>[0]) => {
    nuvem = new AmigosFalsos(cenario)
    simularAmigos(nuvem)
  }
  const segunda = (semanas: number) => somarDias(inicioSemana(hojeISO()), 7 * semanas)
  const semanaCheia = (semanas: number) => [0, 2, 4].map((d) => somarDias(segunda(semanas), d))

  beforeEach(() => trocarPara('juntos'))

  it('guarda desafios e combinados com a lista', async () => {
    await atualizarAmigos()
    expect((await guardado())?.juntos?.desafios).toHaveLength(4)
    nuvem.offline = true
    await expect(atualizarAmigos()).rejects.toMatchObject({ codigo: 'rede' })
    expect((await guardado())?.juntos?.combinados).toHaveLength(4)
  })

  it('sem o SQL, esconde e só tenta de novo no dia seguinte', async () => {
    trocarPara('sem-sql')
    await atualizarAmigos()
    expect(await guardado()).toMatchObject({ juntos: null, semJuntosEm: hojeISO() })
    expect((await guardado())?.lista).toHaveLength(6)
    nuvem.semSql = false
    await atualizarAmigos()
    expect((await guardado())?.juntos).toBeNull()
    await db.amigos.update('amigos', { semJuntosEm: somarDias(hojeISO(), -1) })
    await atualizarAmigos()
    expect((await guardado())?.juntos).toEqual({ desafios: [], combinados: [] })
  })

  it('guarda o desafio que eu cumpri e o bônus, uma vez só', async () => {
    await treinar(...semanaCheia(-2), ...semanaCheia(-1))
    await atualizarAmigos()
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toEqual(['d4'])
    expect((await perfil())?.bonusJuntos).toEqual([{ id: 'c1', data: segunda(0), moedas: 20 }])
  })

  it('sem fechar todas as semanas, não guarda', async () => {
    await treinar(...semanaCheia(-2))
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toBeUndefined()
  })

  it('se a outra pessoa saiu e as minhas semanas já fecharam, conta para mim', async () => {
    const d = nuvem.estado.desafios.find((x) => x.id === 'd1')!
    Object.assign(d, { semanas: 1, inicio: segunda(0) })
    await treinar(...semanaCheia(0))
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toBeUndefined()
    await nuvem.remover('a1')
    await atualizarAmigos()
    expect((await guardado())?.juntos?.desafios.map((x) => x.id)).not.toContain('d1')
    expect((await perfil())?.desafiosCumpridos).toEqual(['d1'])
  })

  it('desafio pela metade que sumiu não conta', async () => {
    await treinar(...semanaCheia(-1))
    await atualizarAmigos()
    await nuvem.sairDoDesafio('d1')
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toBeUndefined()
  })

  it('treino lançado mais de 2 dias depois do fim não muda o resultado', async () => {
    const d = nuvem.estado.desafios.find((x) => x.id === 'd4')!
    d.inicio = segunda(-4)
    await treinar(...semanaCheia(-4))
    await atualizarAmigos()
    expect((await guardado())?.finais).toEqual({ d4: [3, 0] })
    await treinar(...semanaCheia(-3))
    await atualizarAmigos()
    await nuvem.remover('a2')
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toBeUndefined()
  })

  it('o outro celular já contou os treinos que este ainda não tem', async () => {
    const d = nuvem.estado.desafios.find((x) => x.id === 'd4')!
    Object.assign(d, { inicio: segunda(-3), meusDias: [3, 4] })
    await atualizarAmigos()
    expect((await perfil())?.desafiosCumpridos).toEqual(['d4'])
  })

  it('treino apagado depois do bônus não tira as moedas', async () => {
    await atualizarAmigos()
    await db.sessoes.clear()
    nuvem.estado.combinados = []
    await atualizarAmigos()
    expect((await perfil())?.bonusJuntos).toHaveLength(1)
  })
})
