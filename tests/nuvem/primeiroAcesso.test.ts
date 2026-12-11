import { afterEach, describe, expect, it } from 'vitest'
import { BancoBora, novoId } from '@/db/banco'
import { moedasGastas, saldoDaLoja } from '@/dominio/loja'
import { moedasGanhas, saldoMoedas } from '@/dominio/moedas'
import { apagarTudoDe, avaliar, baixar, juntar, levar, usarSoDaConta } from '@/nuvem/primeiroAcesso'
import { ErroDeRede, MemoriaRepositorio } from '@/nuvem/repositorio'
import { estadoInicial, sincronizar } from '@/nuvem/sincronizar'
import type { Ficha, Perfil, Sessao } from '@/tipos'

const UID = 'conta-1'
const abertos: BancoBora[] = []

async function celular(): Promise<BancoBora> {
  const banco = new BancoBora(`teste-${novoId()}`)
  await banco.open()
  abertos.push(banco)
  return banco
}

function perfil(nome: string, compras: string[]): Perfil {
  return {
    id: 'perfil',
    nome,
    nascimento: null,
    alturaCm: 175,
    pesoMetaKg: null,
    objetivo: 'hipertrofia',
    diasPorSemana: 4,
    experiencia: 'iniciante',
    nomeMascote: 'Capi',
    criadoEm: '2026-12-01T10:00:00.000Z',
    compras,
  }
}

function ficha(nome: string): Ficha {
  return {
    id: novoId(),
    nome,
    inicio: '2026-12-01',
    ativa: true,
    origem: 'manual',
    observacoes: null,
    criadaEm: '2026-12-01T10:00:00.000Z',
  }
}

function sessao(nomeTreino: string): Sessao {
  return {
    id: novoId(),
    data: '2026-12-10',
    treinoId: null,
    nomeTreino,
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-12-10T10:00:00.000Z',
    fim: '2026-12-10T11:00:00.000Z',
    sensacao: null,
    notas: null,
  }
}

async function preencher(banco: BancoBora, nome: string, compras: string[]) {
  const f = ficha(`Ficha de ${nome}`)
  const s = sessao(`Treino de ${nome}`)
  await banco.perfil.put(perfil(nome, compras))
  await banco.fichas.add(f)
  await banco.sessoes.add(s)
  return { ficha: f, sessao: s }
}

async function nuvemCom(repo: MemoriaRepositorio, nome: string, compras: string[]) {
  const outro = await celular()
  await outro.sync.put(estadoInicial(UID))
  const dados = await preencher(outro, nome, compras)
  expect((await sincronizar(outro, repo, UID)).ok).toBe(true)
  return dados
}

afterEach(async () => {
  for (const banco of abertos.splice(0)) {
    banco.close()
    await banco.delete()
  }
})

describe('primeiro acesso', () => {
  it('sem dados no celular nem na conta vai para a abertura já vinculado', async () => {
    const a = await celular()
    expect(await avaliar(a, new MemoriaRepositorio(), UID)).toBe('abertura')
    expect((await a.sync.get('estado'))?.uid).toBe(UID)
    expect(await avaliar(a, new MemoriaRepositorio(), UID)).toBe('pronto')
  })

  it('leva os treinos do celular para a conta vazia', async () => {
    const a = await celular()
    const repo = new MemoriaRepositorio()
    const local = await preencher(a, 'Dan', [])
    expect(await avaliar(a, repo, UID)).toBe('levar')
    await levar(a, repo, UID)
    expect(await repo.existePerfil(UID)).toBe(true)
    expect(await repo.contar(UID)).toBe(3)
    expect((await a.sessoes.get(local.sessao.id))?.nomeTreino).toBe('Treino de Dan')
    expect((await a.sync.get('estado'))?.pendentes).toBe(0)
  })

  it('baixa os treinos da conta num celular vazio e avisa o progresso', async () => {
    const repo = new MemoriaRepositorio()
    const remoto = await nuvemCom(repo, 'Dan', ['bone-vermelho'])
    const a = await celular()
    expect(await avaliar(a, repo, UID)).toBe('baixar')
    const passos: number[] = []
    await baixar(a, repo, UID, (f) => passos.push(f))
    expect(passos.at(-1)).toBe(1)
    expect((await a.perfil.get('perfil'))?.nome).toBe('Dan')
    expect(await a.sessoes.get(remoto.sessao.id)).toBeDefined()
    expect(await a.exclusoes.count()).toBe(0)
  })

  it('juntar mantém os treinos dos dois lados, une as compras e deixa uma ficha ativa', async () => {
    const repo = new MemoriaRepositorio()
    const remoto = await nuvemCom(repo, 'Dan', ['bone-vermelho'])
    const a = await celular()
    const local = await preencher(a, 'Danillo', ['oculos-escuros'])
    expect(await avaliar(a, repo, UID)).toBe('juntar')
    await juntar(a, repo, UID)
    expect(await a.sessoes.get(local.sessao.id)).toBeDefined()
    expect(await a.sessoes.get(remoto.sessao.id)).toBeDefined()
    const p = await a.perfil.get('perfil')
    expect(p?.nome).toBe('Dan')
    expect([...(p?.compras ?? [])].sort()).toEqual(['bone-vermelho', 'oculos-escuros'])
    const sessoes = await a.sessoes.toArray()
    expect(moedasGastas(p?.compras)).toBe(180)
    expect(saldoDaLoja(sessoes, 4, p?.compras)).toBe(saldoMoedas(moedasGanhas(sessoes, 4), 180))
    const ativas = (await a.fichas.toArray()).filter((f) => f.ativa)
    expect(ativas.map((f) => f.id)).toEqual([remoto.ficha.id])
    expect(await repo.contar(UID)).toBe(5)
    expect((await a.sync.get('estado'))?.pendentes).toBe(0)
  })

  it('juntar sem internet devolve o perfil local e não vincula', async () => {
    const repo = new MemoriaRepositorio()
    await nuvemCom(repo, 'Dan', [])
    const a = await celular()
    await preencher(a, 'Danillo', [])
    repo.offline = true
    await expect(juntar(a, repo, UID)).rejects.toBeInstanceOf(ErroDeRede)
    expect((await a.perfil.get('perfil'))?.nome).toBe('Danillo')
    expect(await a.sync.get('estado')).toBeUndefined()
  })

  it('usar só os da conta apaga o que era do celular', async () => {
    const repo = new MemoriaRepositorio()
    const remoto = await nuvemCom(repo, 'Dan', [])
    const a = await celular()
    const local = await preencher(a, 'Danillo', [])
    await usarSoDaConta(a, repo, UID)
    expect(await a.sessoes.get(local.sessao.id)).toBeUndefined()
    expect(await a.sessoes.get(remoto.sessao.id)).toBeDefined()
    expect(await repo.contar(UID)).toBe(3)
  })

  it('usar só os da conta sem internet não apaga nada', async () => {
    const repo = new MemoriaRepositorio()
    await nuvemCom(repo, 'Dan', [])
    const a = await celular()
    const local = await preencher(a, 'Danillo', [])
    repo.offline = true
    await expect(usarSoDaConta(a, repo, UID)).rejects.toBeInstanceOf(ErroDeRede)
    expect(await a.sessoes.get(local.sessao.id)).toBeDefined()
  })

  it('dados de outra conta pedem para apagar antes de continuar', async () => {
    const repo = new MemoriaRepositorio()
    await nuvemCom(repo, 'Dan', [])
    const a = await celular()
    await a.sync.put(estadoInicial('conta-2'))
    await preencher(a, 'Outra', [])
    expect(await avaliar(a, repo, UID)).toBe('outraConta')
    await apagarTudoDe(a)
    expect(await a.exclusoes.count()).toBe(0)
    expect(await avaliar(a, repo, UID)).toBe('baixar')
  })

  it('sem internet a avaliação falha com erro de rede', async () => {
    const repo = new MemoriaRepositorio()
    repo.offline = true
    const a = await celular()
    await preencher(a, 'Dan', [])
    await expect(avaliar(a, repo, UID)).rejects.toBeInstanceOf(ErroDeRede)
    expect(await a.sync.get('estado')).toBeUndefined()
  })
})
