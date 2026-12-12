// @vitest-environment node
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { BancoDeTeste } from './bancoDeTeste'

const uid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [ANA, BIA, CAIO] = [uid(1), uid(2), uid(3)]

let modelo: BancoDeTeste
let banco: BancoDeTeste

beforeAll(async () => {
  banco = await BancoDeTeste.criar()
  for (const [id, apelido] of [
    [ANA, 'Ana'],
    [BIA, 'Bia'],
    [CAIO, 'Caio'],
  ]) {
    await banco.conta(id)
    await banco.como(id, 'select amigos_entrar($1, true)', [apelido])
  }
  modelo = banco
}, 60_000)

beforeEach(async () => {
  banco = await modelo.copia()
}, 30_000)

afterEach(() => banco.pg.close())

const codigo = async (id: string) =>
  (await banco.como<{ codigo: string }>(id, 'select codigo from amigos_meu_cartao()'))[0].codigo

const pedir = async (de: string, para: string) =>
  (await banco.como<{ r: string }>(de, 'select amigos_pedir($1) as r', [await codigo(para)]))[0].r

async function amigas() {
  await pedir(ANA, BIA)
  await banco.como(BIA, 'select amigos_aceitar($1)', [ANA])
}

interface Linha {
  uid: string
  situacao: string
  apelido: string
  dias: number | null
  treinou_hoje: boolean | null
  semanas: number | null
  meta: number | null
}

const hoje = async () =>
  (await banco.pg.query<{ d: string }>('select current_date::text as d')).rows[0].d

const lista = async (id: string) =>
  banco.como<Linha>(id, 'select * from amigos_lista($1)', [await hoje()])

async function publicar(id: string, semanasAte = 'current_date + 6') {
  await banco.como(
    id,
    `select amigos_publicar('Pipoca', 4, '{"cabeca":"bone"}', 4, 7, ${semanasAte},
       array[current_date, current_date - 40, current_date - 90, current_date + 30])`,
  )
}

describe('quem está fora', () => {
  it('sem conta, não chama função nem lê tabela', async () => {
    for (const sql of [
      'select * from cartoes',
      'select * from amigos_meu_cartao()',
      "select * from amigos_convite('ABCDEFGH')",
      'select * from amigos_lista(current_date)',
    ])
      await expect(banco.como(null, sql)).rejects.toThrow(/permission denied/)
  })

  it('com conta, não lê nem grava nenhuma tabela direto', async () => {
    for (const tabela of ['cartoes', 'dias_treinados', 'amizades', 'bloqueios', 'denuncias']) {
      await expect(banco.como(ANA, `select * from ${tabela}`)).rejects.toThrow(/permission denied/)
      await expect(banco.como(ANA, `delete from ${tabela}`)).rejects.toThrow(/permission denied/)
    }
  })

  it('não usa as funções de apoio', async () => {
    await expect(banco.como(ANA, 'select amigos_bloqueados($1, $2)', [BIA, CAIO])).rejects.toThrow(
      /permission denied/,
    )
    await expect(banco.como(ANA, 'select amigos_novo_codigo()')).rejects.toThrow(
      /permission denied/,
    )
  })

  it('os treinos de uma conta continuam invisíveis para a amiga', async () => {
    await amigas()
    const linhas = await banco.como<{ uid: string }>(ANA, 'select uid from registros')
    expect(linhas.map((l) => l.uid)).toEqual([ANA])
  })

  it('quem não entrou em Amigos não pede nem lista', async () => {
    await banco.conta(uid(9))
    await expect(banco.como(uid(9), 'select * from amigos_lista(current_date)')).rejects.toThrow(
      'sem_cartao',
    )
    await expect(
      banco.como(uid(9), 'select * from amigos_convite($1)', [await codigo(ANA)]),
    ).rejects.toThrow('sem_cartao')
  })
})

describe('entrada', () => {
  it('menor de 16 ou sem nascimento não entra', async () => {
    const { rows } = await banco.pg.query<{ novo: string; certo: string }>(
      `select (current_date - interval '16 years' + interval '1 day')::date::text as novo,
              (current_date - interval '16 years')::date::text as certo`,
    )
    await banco.conta(uid(10), rows[0].novo)
    await banco.conta(uid(11), null)
    await banco.conta(uid(12), rows[0].certo)
    const entrar = (id: string) => banco.como(id, "select amigos_entrar('Teste', true)")
    await expect(entrar(uid(10))).rejects.toThrow('idade')
    await expect(entrar(uid(11))).rejects.toThrow('idade')
    await expect(entrar(uid(12))).resolves.toBeDefined()
  })

  it('recusa apelido curto, longo ou com caractere escondido', async () => {
    for (const ruim of ['A', 'A'.repeat(21), 'Ana\u202e', '<b>Ana</b>', 'Ana\n'])
      await expect(
        banco.como(ANA, 'select amigos_entrar($1, true)', [ruim.replace('\n', '\nx')]),
      ).rejects.toThrow(/apelido/)
    await banco.como(ANA, 'select amigos_entrar($1, false)', ['  João_22  '])
    expect(await banco.como(ANA, 'select apelido, mostra_hoje from amigos_meu_cartao()')).toEqual([
      { apelido: 'João_22', mostra_hoje: false },
    ])
  })

  it('mudar o apelido mantém o código', async () => {
    const antes = await codigo(ANA)
    await banco.como(ANA, "select amigos_entrar('Aninha', true)")
    expect(await codigo(ANA)).toBe(antes)
  })
})

describe('convite e amizade', () => {
  it('o convite mostra só apelido e Capi', async () => {
    await publicar(BIA)
    const [linha] = await banco.como(ANA, 'select * from amigos_convite($1)', [
      ` ${(await codigo(BIA)).toLowerCase()} `,
    ])
    expect(linha).toEqual({
      situacao: 'nenhuma',
      apelido: 'Bia',
      capi: 'Pipoca',
      estagio: 4,
      visual: { cabeca: 'bone' },
    })
  })

  it('pedido não mostra treinos até ser aceito', async () => {
    await publicar(ANA)
    await publicar(BIA)
    expect(await pedir(ANA, BIA)).toBe('enviado')
    const oculto = { dias: null, treinou_hoje: null, semanas: null, meta: null }
    expect((await lista(ANA))[0]).toMatchObject({ situacao: 'enviado', ...oculto })
    expect((await lista(BIA))[0]).toMatchObject({ situacao: 'recebido', ...oculto })
    await banco.como(BIA, 'select amigos_aceitar($1)', [ANA])
    expect((await lista(ANA))[0]).toMatchObject({
      situacao: 'amigo',
      dias: 1,
      treinou_hoje: true,
      semanas: 7,
      meta: 4,
    })
  })

  it('quem pediu não aceita o próprio pedido, e estranho também não', async () => {
    await pedir(ANA, BIA)
    await expect(banco.como(ANA, 'select amigos_aceitar($1)', [BIA])).rejects.toThrow('inexistente')
    await expect(banco.como(CAIO, 'select amigos_aceitar($1)', [BIA])).rejects.toThrow(
      'inexistente',
    )
    expect(await lista(CAIO)).toEqual([])
  })

  it('pedidos cruzados viram amizade na hora', async () => {
    await pedir(ANA, BIA)
    expect(await pedir(BIA, ANA)).toBe('amigo')
    expect((await lista(ANA))[0].situacao).toBe('amigo')
  })

  it('código trocado para de funcionar, e o próprio código não vale', async () => {
    const velho = await codigo(BIA)
    await banco.como(BIA, 'select amigos_trocar_codigo()')
    await expect(banco.como(ANA, 'select amigos_pedir($1)', [velho])).rejects.toThrow('inexistente')
    await expect(pedir(ANA, ANA)).rejects.toThrow('inexistente')
  })

  it('para em 30 pedidos abertos', async () => {
    for (let n = 100; n < 131; n++) {
      await banco.conta(uid(n))
      await banco.como(uid(n), 'select amigos_entrar($1, true)', [`Pessoa ${n}`])
    }
    for (let n = 100; n < 130; n++) await pedir(ANA, uid(n))
    await expect(pedir(ANA, uid(130))).rejects.toThrow('limite')
  }, 60_000)
})

describe('o que o amigo vê', () => {
  it('"Treinou hoje" escondido não aparece', async () => {
    await amigas()
    await publicar(BIA)
    await banco.como(BIA, "select amigos_entrar('Bia', false)")
    expect((await lista(ANA))[0]).toMatchObject({ treinou_hoje: null, dias: 1 })
  })

  it('aceita a Capi no primeiro estágio', async () => {
    await amigas()
    await banco.como(
      BIA,
      "select amigos_publicar('Capi', 0, '{}', 3, 0, current_date, array[]::date[])",
    )
    expect((await lista(ANA))[0]).toMatchObject({ dias: 0, semanas: 0, treinou_hoje: false })
  })

  it('semanas seguidas vencidas viram zero', async () => {
    await amigas()
    await publicar(BIA, 'current_date - 1')
    expect((await lista(ANA))[0].semanas).toBe(0)
  })

  it('guarda só os últimos 60 dias e tira treino apagado', async () => {
    await publicar(BIA)
    const dias = () =>
      banco.pg.query('select data from dias_treinados where uid = $1', [BIA]).then((r) => r.rows)
    expect(await dias()).toHaveLength(2)
    await banco.como(BIA, "select amigos_publicar('Pipoca', 4, '{}', 4, 7, null, array[]::date[])")
    expect(await dias()).toHaveLength(0)
  })

  it('não dá para ver outro dia mandando uma data qualquer', async () => {
    await amigas()
    await publicar(BIA)
    const [l] = await banco.como<Linha>(ANA, 'select * from amigos_lista(current_date - 40)')
    expect(l.treinou_hoje).toBe(false)
  })
})

describe('remover, bloquear e denunciar', () => {
  it('remover some dos dois lados', async () => {
    await amigas()
    await banco.como(ANA, 'select amigos_remover($1)', [BIA])
    expect(await lista(ANA)).toEqual([])
    expect(await lista(BIA)).toEqual([])
  })

  it('bloqueada não encontra nem pede, nos dois sentidos, até desbloquear', async () => {
    await amigas()
    await banco.como(ANA, 'select amigos_bloquear($1)', [BIA])
    expect(await lista(BIA)).toEqual([])
    expect(await banco.como(BIA, 'select * from amigos_convite($1)', [await codigo(ANA)])).toEqual(
      [],
    )
    await expect(pedir(BIA, ANA)).rejects.toThrow('inexistente')
    await expect(pedir(ANA, BIA)).rejects.toThrow('inexistente')
    await banco.como(BIA, 'select amigos_desbloquear($1)', [ANA])
    await expect(pedir(BIA, ANA)).rejects.toThrow('inexistente')
    expect(await banco.como(ANA, 'select * from amigos_lista_bloqueados()')).toEqual([
      { uid: BIA, apelido: 'Bia' },
    ])
    await banco.como(ANA, 'select amigos_desbloquear($1)', [BIA])
    expect(await pedir(BIA, ANA)).toBe('enviado')
  })

  it('sair de Amigos e voltar não fura o bloqueio', async () => {
    await amigas()
    await banco.como(ANA, 'select amigos_bloquear($1)', [BIA])
    await banco.como(BIA, 'select amigos_sair()')
    await banco.como(BIA, "select amigos_entrar('Outra', true)")
    await expect(pedir(BIA, ANA)).rejects.toThrow('inexistente')
  })

  it('denúncia só entre conhecidos e uma vez por dia', async () => {
    const total = async () =>
      (await banco.pg.query<{ n: number }>('select count(*)::int as n from denuncias')).rows[0].n
    await banco.como(CAIO, "select amigos_denunciar($1, 'apelido')", [ANA])
    expect(await total()).toBe(0)
    await pedir(ANA, BIA)
    await banco.como(BIA, "select amigos_denunciar($1, 'apelido')", [ANA])
    await banco.como(BIA, "select amigos_denunciar($1, 'incomodo')", [ANA])
    expect(await total()).toBe(1)
  })
})

describe('excluir a conta', () => {
  it('apaga cartão, dias, amizades e treinos, e some da lista da amiga', async () => {
    await amigas()
    await publicar(BIA)
    await banco.como(BIA, 'select excluir_conta()')
    expect(await lista(ANA)).toEqual([])
    for (const tabela of ['cartoes', 'dias_treinados', 'registros'])
      expect(
        (await banco.pg.query(`select 1 from ${tabela} where uid = $1`, [BIA])).rows,
      ).toHaveLength(0)
  })
})

describe('sincronização dos treinos', () => {
  const gravar = (id: string, dono: string, em: string, nome: string) =>
    banco.como(
      id,
      `insert into registros (uid, tabela, id, dados, atualizado_em) values ($1, 'fichas', 'f1', $2, $3)
       on conflict (uid, tabela, id) do update
       set dados = excluded.dados, atualizado_em = excluded.atualizado_em`,
      [dono, JSON.stringify({ nome }), em],
    )

  it('vale a versão mais nova, e ninguém grava no lugar de outra pessoa', async () => {
    await gravar(ANA, ANA, '2026-12-02', 'nova')
    await gravar(ANA, ANA, '2026-12-01', 'velha')
    expect(await banco.como(ANA, "select dados from registros where tabela = 'fichas'")).toEqual([
      { dados: { nome: 'nova' } },
    ])
    await expect(gravar(ANA, BIA, '2026-12-03', 'invasora')).rejects.toThrow(/row-level security/)
  })
})
