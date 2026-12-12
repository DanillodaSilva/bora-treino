// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { BancoDeTeste } from './bancoDeTeste'

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [ANA, BIA] = [uid(1), uid(2)]
const FICHA = { v: 1, nome: 'ABC', treinos: [{ nome: 'Peito', dias: [1], exercicios: [] }] }

let modelo: BancoDeTeste
let banco: BancoDeTeste

beforeAll(async () => {
  modelo = await BancoDeTeste.criar()
  await modelo.conta(ANA)
  await modelo.conta(BIA)
}, 60_000)

beforeEach(async () => {
  banco = await modelo.copia()
}, 30_000)

afterEach(() => banco.pg.close())

const enviar = async (de: string | null, ficha: unknown = FICHA) =>
  (await banco.como<{ r: string }>(de, 'select ficha_enviar($1) as r', [JSON.stringify(ficha)]))[0]
    .r
const abrir = async (de: string | null, codigo: string) =>
  (await banco.como<{ r: unknown }>(de, 'select ficha_abrir($1) as r', [codigo]))[0].r
const apagar = (de: string | null, codigo: string) =>
  banco.como(de, 'select ficha_apagar($1)', [codigo])
const total = async () =>
  (await banco.pg.query<{ n: number }>('select count(*)::int as n from fichas_enviadas')).rows[0].n
const vencer = (codigo: string) =>
  banco.pg.query(
    "update fichas_enviadas set expira_em = now() - interval '1 second' where codigo = $1",
    [codigo],
  )

describe('fichas.sql', () => {
  it('cria um código do alfabeto combinado e outra conta abre só a ficha', async () => {
    const codigo = await enviar(ANA)
    expect(codigo).toMatch(/^[A-HJKMNP-Z2-9]{8}$/)
    const aberta = await abrir(BIA, codigo)
    expect(aberta).toEqual(FICHA)
    expect(JSON.stringify(aberta)).not.toContain(ANA)
  })

  it('a mesma ficha devolve o mesmo código e renova os 30 dias', async () => {
    const codigo = await enviar(ANA)
    await banco.pg.query("update fichas_enviadas set expira_em = now() + interval '1 day'")
    expect(await enviar(ANA)).toBe(codigo)
    const { rows } = await banco.pg.query<{ ok: boolean }>(
      "select expira_em > now() + interval '29 days' as ok from fichas_enviadas",
    )
    expect(rows).toEqual([{ ok: true }])
    expect(await enviar(BIA)).not.toBe(codigo)
  })

  it('a 21ª ficha ativa dá limite, e as vencidas abrem espaço', async () => {
    const codigos: string[] = []
    for (let i = 0; i < 20; i++) codigos.push(await enviar(ANA, { ...FICHA, nome: `F${i}` }))
    expect(new Set(codigos).size).toBe(20)
    await expect(enviar(ANA, { ...FICHA, nome: 'F20' })).rejects.toThrow('limite')
    expect(await enviar(ANA, { ...FICHA, nome: 'F3' })).toBe(codigos[3])
    await vencer(codigos[0])
    await enviar(ANA, { ...FICHA, nome: 'F20' })
    expect(await total()).toBe(20)
  })

  it('ao enviar, some também o que venceu de outras pessoas', async () => {
    await vencer(await enviar(BIA))
    await enviar(ANA)
    expect(await total()).toBe(1)
  })

  it('código vencido, apagado e que nunca existiu dão a mesma resposta', async () => {
    const vencido = await enviar(ANA)
    await vencer(vencido)
    const apagado = await enviar(ANA, { ...FICHA, nome: 'Outra' })
    await apagar(ANA, apagado)
    const respostas = await Promise.all(
      [vencido, apagado, 'ZZZZZZZZ', '', "' or 1=1"].map((c) =>
        abrir(BIA, c).catch((e: { message: string; code: string }) => [e.message, e.code]),
      ),
    )
    for (const r of respostas) expect(r).toEqual(['inexistente', 'P0001'])
  })

  it('ninguém apaga a ficha de outra pessoa', async () => {
    const codigo = await enviar(ANA)
    await apagar(BIA, codigo)
    expect(await abrir(BIA, codigo)).toEqual(FICHA)
    await apagar(ANA, codigo)
    expect(await total()).toBe(0)
  })

  it('sem conta não executa nada, e as funções internas são fechadas', async () => {
    const codigo = await enviar(ANA)
    await expect(enviar(null)).rejects.toThrow(/permission denied/)
    await expect(abrir(null, codigo)).rejects.toThrow(/permission denied/)
    await expect(apagar(null, codigo)).rejects.toThrow(/permission denied/)
    for (const f of ['ficha_eu', 'ficha_novo_codigo'])
      await expect(banco.como(ANA, `select ${f}()`)).rejects.toThrow(/permission denied/)
  })

  it('a tabela não é lida nem escrita direto', async () => {
    await enviar(ANA)
    for (const quem of [ANA, null])
      for (const sql of [
        'select * from fichas_enviadas',
        'delete from fichas_enviadas',
        "update fichas_enviadas set expira_em = now() + interval '10 years'",
        "insert into fichas_enviadas (codigo, uid, ficha) values ('ABCD2345', auth.uid(), '{}')",
      ])
        await expect(banco.como(quem, sql)).rejects.toThrow(/permission denied/)
  })

  it('recusa o que não é objeto e o que passa de 32 KB', async () => {
    await expect(enviar(ANA, [1])).rejects.toThrow(/violates check/)
    const grande = { ...FICHA, nome: Array.from({ length: 6000 }, (_, i) => i * 7919).join('-') }
    await expect(enviar(ANA, grande)).rejects.toThrow(/violates check/)
  })

  it('excluir a conta apaga as fichas dela', async () => {
    await enviar(ANA)
    const daBia = await enviar(BIA)
    await banco.pg.query('delete from auth.users where id = $1', [ANA])
    expect(await total()).toBe(1)
    expect(await abrir(BIA, daBia)).toEqual(FICHA)
  })
})
