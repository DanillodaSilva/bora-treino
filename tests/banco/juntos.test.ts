// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import juntos from '../../supabase/juntos.sql?raw'
import { BancoDeTeste } from './bancoDeTeste'

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [ANA, BIA, CAIO, DUDA, EVA, FABI] = [1, 2, 3, 4, 5, 6].map(uid)

let modelo: BancoDeTeste
let banco: BancoDeTeste

async function amigas(x: string, y: string) {
  const [{ codigo }] = await banco.como<{ codigo: string }>(
    y,
    'select codigo from amigos_meu_cartao()',
  )
  await banco.como(x, 'select amigos_pedir($1)', [codigo])
  await banco.como(y, 'select amigos_aceitar($1)', [x])
}

beforeAll(async () => {
  banco = await BancoDeTeste.criar()
  const nomes = ['Ana', 'Bia', 'Caio', 'Duda', 'Eva', 'Fabi']
  for (const [i, id] of [ANA, BIA, CAIO, DUDA, EVA, FABI].entries()) {
    await banco.conta(id)
    await banco.como(id, 'select amigos_entrar($1, true)', [nomes[i]])
  }
  for (const amiga of [BIA, DUDA, EVA, FABI]) await amigas(ANA, amiga)
  modelo = banco
}, 60_000)

beforeEach(async () => {
  banco = await modelo.copia()
}, 30_000)

afterEach(() => banco.pg.close())

interface Desafio {
  id: string
  uid: string
  pediu: string
  semanas: number
  inicio: string
  aceito: boolean
  minha_meta: number | null
  meta_amigo: number | null
  meus_dias: number[] | null
  dias_amigo: number[] | null
}

interface Combinado {
  id: string
  uid: string
  pediu: string
  data: string
  hora: string
  onde: string | null
  aceito: boolean
  os_dois_treinaram: boolean
}

const lista = async (id: string) =>
  (
    await banco.como<{ r: { desafios: Desafio[]; combinados: Combinado[] } }>(
      id,
      'select juntos_lista(current_date) as r',
    )
  )[0].r

const desafiar = async (de: string, para: string | null, semanas = 2) =>
  (
    await banco.como<{ id: string }>(de, 'select juntos_desafiar($1, $2, current_date) as id', [
      para,
      semanas,
    ])
  )[0].id

const responder = (id: string, desafio: string, aceita = true) =>
  banco.como(id, 'select juntos_responder_desafio($1, $2)', [desafio, aceita])

const sair = (id: string, desafio: string) =>
  banco.como(id, 'select juntos_sair_do_desafio($1)', [desafio])

const combinar = async (
  de: string,
  para: string,
  { dias = 0, hora = '19:00', onde = null as string | null } = {},
) =>
  (
    await banco.como<{ id: string }>(
      de,
      'select juntos_combinar($1, current_date + $2::int, $3, $4, current_date) as id',
      [para, dias, hora, onde],
    )
  )[0].id

const topar = (id: string, combinado: string, aceita = true) =>
  banco.como(id, 'select juntos_responder_combinado($1, $2)', [combinado, aceita])

const cancelar = (id: string, combinado: string) =>
  banco.como(id, 'select juntos_cancelar_combinado($1)', [combinado])

const publicar = (id: string, meta: number, dias = 'array[]::date[]') =>
  banco.como(id, `select amigos_publicar('Capi', 1, '{}', ${meta}, 0, null, ${dias})`)

const treinou = (id: string, ...dias: string[]) =>
  banco.pg.exec(
    dias.map((d) => `insert into dias_treinados (uid, data) values ('${id}', ${d});`).join(''),
  )

const total = async (tabela: string) =>
  (await banco.pg.query<{ n: number }>(`select count(*)::int as n from ${tabela}`)).rows[0].n

describe('quem está fora', () => {
  it('o arquivo roda de novo sem erro e guarda o que já existe', async () => {
    await desafiar(ANA, BIA)
    await banco.pg.exec(juntos)
    await banco.pg.exec(juntos)
    expect((await lista(ANA)).desafios).toHaveLength(1)
  })

  it('sem conta, não chama função nem lê tabela', async () => {
    for (const sql of [
      'select * from desafios',
      'select * from combinados',
      'select juntos_lista(current_date)',
      `select juntos_desafiar('${BIA}', 2, current_date)`,
    ])
      await expect(banco.como(null, sql)).rejects.toThrow(/permission denied/)
  })

  it('com conta, não lê nem grava as tabelas direto', async () => {
    for (const tabela of ['desafios', 'combinados'])
      for (const sql of [
        `select * from ${tabela}`,
        `delete from ${tabela}`,
        `update ${tabela} set aceito = true`,
        `insert into ${tabela} default values`,
      ])
        await expect(banco.como(ANA, sql)).rejects.toThrow(/permission denied/)
  })

  it('não usa as funções de apoio', async () => {
    for (const sql of [
      `select juntos_dias('${BIA}', current_date, 4)`,
      'select juntos_hoje(current_date)',
      'select juntos_proxima_segunda(current_date)',
      `select juntos_travar_dupla('${BIA}', '${ANA}')`,
    ])
      await expect(banco.como(CAIO, sql)).rejects.toThrow(/permission denied/)
  })

  it('quem não entrou em Amigos não usa nada', async () => {
    await banco.conta(uid(9))
    await expect(lista(uid(9))).rejects.toThrow('sem_cartao')
    await expect(desafiar(uid(9), ANA)).rejects.toThrow('sem_cartao')
  })
})

describe('desafiar', () => {
  it('só um amigo aceito: estranho, eu mesmo, ninguém e quem bloqueou dão o mesmo erro', async () => {
    await banco.como(EVA, 'select amigos_bloquear($1)', [ANA])
    for (const alvo of [CAIO, ANA, EVA, uid(99), null])
      await expect(desafiar(ANA, alvo)).rejects.toThrow('inexistente')
    await banco.como(CAIO, 'select amigos_pedir($1)', [
      (await banco.como<{ codigo: string }>(ANA, 'select codigo from amigos_meu_cartao()'))[0]
        .codigo,
    ])
    await expect(desafiar(ANA, CAIO)).rejects.toThrow('inexistente')
  })

  it('recusa 0 e 5 semanas', async () => {
    for (const semanas of [0, 5])
      await expect(desafiar(ANA, BIA, semanas)).rejects.toThrow(/semanas/)
  })

  it('começa na próxima segunda', async () => {
    const { rows } = await banco.pg.query<Record<string, string>>(
      `select juntos_proxima_segunda('2027-03-03')::text as quarta,
              juntos_proxima_segunda('2027-03-07')::text as domingo,
              juntos_proxima_segunda('2027-03-08')::text as segunda`,
    )
    expect(rows[0]).toEqual({
      quarta: '2027-03-08',
      domingo: '2027-03-08',
      segunda: '2027-03-15',
    })
  })

  it('um por dupla, mesmo se os dois desafiarem', async () => {
    const id = await desafiar(ANA, BIA)
    await expect(desafiar(ANA, BIA)).rejects.toThrow('repetido')
    await expect(desafiar(BIA, ANA)).rejects.toThrow('repetido')
    expect((await lista(BIA)).desafios.map((d) => d.id)).toEqual([id])
    expect((await lista(BIA)).desafios[0]).toMatchObject({ uid: ANA, pediu: ANA, aceito: false })
  })

  it('três por pessoa', async () => {
    for (const amiga of [BIA, DUDA, EVA]) await desafiar(ANA, amiga)
    await expect(desafiar(ANA, FABI)).rejects.toThrow('limite')
    await expect(desafiar(FABI, ANA)).rejects.toThrow('limite')
  })

  it('a data enviada pelo celular não passa de um dia de diferença', async () => {
    await banco.como(ANA, 'select juntos_desafiar($1, 1, current_date + 60)', [BIA])
    const { rows } = await banco.pg.query<{ ok: boolean }>(
      'select inicio <= current_date + 8 as ok from desafios',
    )
    expect(rows[0].ok).toBe(true)
  })
})

describe('responder ao desafio', () => {
  it('só quem recebeu responde, e só da própria dupla', async () => {
    const id = await desafiar(ANA, BIA)
    for (const pessoa of [ANA, CAIO, DUDA])
      for (const aceita of [true, false])
        await expect(responder(pessoa, id, aceita)).rejects.toThrow('inexistente')
    await expect(sair(CAIO, id)).rejects.toThrow('inexistente')
    await expect(responder(BIA, uid(77))).rejects.toThrow('inexistente')
    expect((await lista(ANA)).desafios[0].aceito).toBe(false)
  })

  it('aceitar grava as duas metas, com no mínimo 2 dias', async () => {
    await publicar(ANA, 1)
    await publicar(BIA, 4)
    const id = await desafiar(ANA, BIA)
    expect((await lista(ANA)).desafios[0]).toMatchObject({
      minha_meta: null,
      meta_amigo: null,
      meus_dias: null,
      dias_amigo: null,
    })
    await responder(BIA, id)
    expect((await lista(ANA)).desafios[0]).toMatchObject({ minha_meta: 2, meta_amigo: 4 })
    expect((await lista(BIA)).desafios[0]).toMatchObject({ minha_meta: 4, meta_amigo: 2 })
    await publicar(ANA, 6)
    expect((await lista(ANA)).desafios[0].minha_meta).toBe(2)
    await expect(responder(BIA, id, false)).rejects.toThrow('inexistente')
  })

  it('recusar apaga para os dois', async () => {
    await responder(BIA, await desafiar(ANA, BIA), false)
    expect((await lista(ANA)).desafios).toEqual([])
    await desafiar(BIA, ANA)
  })

  it('depois que já ia começar é tarde, e a lista limpa', async () => {
    const id = await desafiar(ANA, BIA)
    await banco.pg.exec('update desafios set inicio = inicio - 14')
    await expect(responder(BIA, id)).rejects.toThrow('tarde')
    expect((await lista(BIA)).desafios).toEqual([])
    expect(await total('desafios')).toBe(0)
  })

  it('qualquer um dos dois sai quando quiser', async () => {
    const id = await desafiar(ANA, BIA)
    await responder(BIA, id)
    await banco.pg.exec('update desafios set inicio = inicio - 14')
    await sair(BIA, id)
    expect((await lista(ANA)).desafios).toEqual([])
    await expect(sair(ANA, id)).rejects.toThrow('inexistente')
  })
})

describe('andamento do desafio', () => {
  const INICIO = "(date_trunc('week', current_date)::date - 14)"

  async function andamento() {
    const id = await desafiar(ANA, BIA, 4)
    await responder(BIA, id)
    await banco.pg.exec(`update desafios set inicio = ${INICIO}`)
  }

  it('conta os dias de segunda a domingo, sem dizer as datas', async () => {
    await andamento()
    await treinou(ANA, `${INICIO} - 1`, INICIO, `${INICIO} + 6`, `${INICIO} + 7`)
    await treinou(BIA, `${INICIO} + 13`, `${INICIO} + 14`)
    await treinou(CAIO, INICIO)
    const [d] = (await lista(ANA)).desafios
    expect(d.meus_dias).toEqual([2, 1, 0, 0])
    expect(d.dias_amigo).toEqual([0, 1, 1, 0])
    expect(Object.keys(d).sort()).toEqual(
      [
        'id',
        'uid',
        'pediu',
        'semanas',
        'inicio',
        'aceito',
        'minha_meta',
        'meta_amigo',
        'meus_dias',
        'dias_amigo',
      ].sort(),
    )
    const [doOutroLado] = (await lista(BIA)).desafios
    expect(doOutroLado).toMatchObject({ meus_dias: d.dias_amigo, dias_amigo: d.meus_dias })
  })

  it('quem está fora da dupla não vê', async () => {
    await andamento()
    for (const pessoa of [CAIO, DUDA])
      expect(await lista(pessoa)).toEqual({ desafios: [], combinados: [] })
  })

  it('terminado libera a dupla, fica 30 dias e some', async () => {
    const id = await desafiar(ANA, BIA, 1)
    await responder(BIA, id)
    await banco.pg.exec('update desafios set inicio = juntos_proxima_segunda(current_date) - 35')
    expect((await lista(ANA)).desafios).toHaveLength(1)
    await desafiar(BIA, ANA)
    await banco.pg.query(
      'update desafios set inicio = juntos_proxima_segunda(current_date) - 49 where id = $1',
      [id],
    )
    expect((await lista(ANA)).desafios.map((d) => d.id)).not.toContain(id)
    expect(await total('desafios')).toBe(1)
  })
})

describe('combinar treino', () => {
  it('de hoje até 14 dias', async () => {
    await expect(combinar(ANA, BIA, { dias: -1 })).rejects.toThrow('tarde')
    await expect(combinar(ANA, BIA, { dias: 15 })).rejects.toThrow('limite')
    await combinar(ANA, BIA, { dias: 0 })
    await combinar(ANA, BIA, { dias: 14, onde: ' Smart Fit ' })
    expect((await lista(BIA)).combinados).toMatchObject([
      { uid: ANA, pediu: ANA, hora: '19:00', onde: null, aceito: false, os_dois_treinaram: false },
      { onde: 'Smart Fit' },
    ])
  })

  it('só com amigo aceito', async () => {
    for (const alvo of [CAIO, ANA]) await expect(combinar(ANA, alvo)).rejects.toThrow('inexistente')
  })

  it('um por dupla e dia, e cinco por pessoa', async () => {
    await combinar(ANA, BIA)
    await expect(combinar(BIA, ANA)).rejects.toThrow('repetido')
    for (const dias of [1, 2, 3]) await combinar(ANA, BIA, { dias })
    await combinar(ANA, DUDA)
    await expect(combinar(ANA, EVA)).rejects.toThrow('limite')
  })

  it('recusa hora quebrada e "onde" com link, símbolo ou texto longo', async () => {
    await expect(combinar(ANA, BIA, { hora: '19:10' })).rejects.toThrow(/hora/)
    for (const onde of ['http://x.com', '<b>', '(11) 99999', 'a'.repeat(31), 'Academia\u202e'])
      await expect(combinar(ANA, BIA, { onde })).rejects.toThrow(/onde/)
    await combinar(ANA, BIA, { hora: '06:45', onde: "Sant'Ana 2º andar, sala B-1." })
    await combinar(ANA, DUDA, { onde: '   ' })
    expect((await lista(DUDA)).combinados[0].onde).toBeNull()
  })

  it('só quem recebeu responde, e qualquer um cancela', async () => {
    const id = await combinar(ANA, BIA)
    for (const pessoa of [ANA, CAIO]) await expect(topar(pessoa, id)).rejects.toThrow('inexistente')
    await expect(cancelar(CAIO, id)).rejects.toThrow('inexistente')
    await topar(BIA, id)
    expect((await lista(ANA)).combinados[0].aceito).toBe(true)
    await cancelar(ANA, id)
    expect((await lista(BIA)).combinados).toEqual([])
    await topar(BIA, await combinar(ANA, BIA), false)
    expect((await lista(ANA)).combinados).toEqual([])
  })

  it('depois do dia é tarde para topar e cancelar, e some com 8 dias', async () => {
    const id = await combinar(ANA, BIA)
    await banco.pg.exec('update combinados set data = current_date - 2')
    await expect(topar(BIA, id)).rejects.toThrow('tarde')
    await expect(cancelar(BIA, id)).rejects.toThrow('tarde')
    await banco.pg.exec('update combinados set data = current_date - 7')
    expect((await lista(ANA)).combinados).toHaveLength(1)
    await banco.pg.exec('update combinados set data = current_date - 8')
    expect((await lista(ANA)).combinados).toEqual([])
    expect(await total('combinados')).toBe(0)
  })

  it('diz que os dois treinaram, e nunca que só um treinou', async () => {
    const id = await combinar(ANA, BIA)
    await treinou(BIA, 'current_date')
    const antes = (await lista(ANA)).combinados[0]
    await topar(BIA, id)
    expect((await lista(ANA)).combinados[0]).toEqual({ ...antes, aceito: true })
    expect((await lista(ANA)).combinados[0].os_dois_treinaram).toBe(false)
    await banco.como(BIA, "select amigos_entrar('Bia', false)")
    await treinou(ANA, 'current_date')
    for (const pessoa of [ANA, BIA])
      expect((await lista(pessoa)).combinados[0].os_dois_treinaram).toBe(true)
  })

  it('sem aceitar, os dois treinarem não conta', async () => {
    await combinar(ANA, BIA)
    await treinou(ANA, 'current_date')
    await treinou(BIA, 'current_date')
    expect((await lista(ANA)).combinados[0].os_dois_treinaram).toBe(false)
  })
})

describe('some junto com a amizade', () => {
  for (const [nome, sql] of [
    ['remover', `select amigos_remover('${BIA}')`],
    ['bloquear', `select amigos_bloquear('${BIA}')`],
    ['sair de Amigos', 'select amigos_sair()'],
    ['excluir a conta', 'select excluir_conta()'],
  ])
    it(nome, async () => {
      await responder(BIA, await desafiar(ANA, BIA))
      await topar(BIA, await combinar(ANA, BIA))
      await banco.como(ANA, sql)
      expect(await lista(BIA)).toEqual({ desafios: [], combinados: [] })
      expect([await total('desafios'), await total('combinados')]).toEqual([0, 0])
    })
})
