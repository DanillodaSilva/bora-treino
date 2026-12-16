import type { Amigo, CartaoPublico, Convite, MeuCartao, Motivo, Situacao } from '@/dominio/amigos'
import { hojeISO, inicioSemana, somarDias } from '@/dominio/datas'
import {
  type Combinado,
  type Desafio,
  faseDoDesafio,
  type Juntos,
  type NovoCombinado,
  proximaSegunda,
} from '@/dominio/juntos'
import type { DataISO } from '@/tipos'
import { type Bloqueado, ErroAmigos, type NuvemAmigos } from './amigos'

export type CenarioAmigos =
  'entrada' | 'vazio' | 'lista' | 'offline' | 'sem-sql' | 'juntos' | 'resultados'

const pessoa = (
  uid: string,
  apelido: string,
  capi: string,
  estagio: number,
  visual: Amigo['visual'],
  resto: Partial<Amigo> = {},
): Amigo => ({
  uid,
  apelido,
  capi,
  estagio,
  visual,
  situacao: 'amigo',
  meta: 4,
  dias: 0,
  treinouHoje: false,
  semanas: 0,
  ...resto,
})

const OCULTO = { meta: null, dias: null, treinouHoje: null, semanas: null }

const LISTA: Amigo[] = [
  pessoa(
    'a1',
    'Juliana',
    'Pipoca',
    6,
    { cabeca: 'bone-vermelho', corpo: 'camiseta-azul', cenario: 'cenario-praia' },
    {
      dias: 3,
      treinouHoje: true,
      semanas: 9,
    },
  ),
  pessoa(
    'a2',
    'Rafa do Crossfit',
    'Trovão',
    8,
    { corpo: 'camiseta-bora', rosto: 'oculos-escuros' },
    {
      meta: 5,
      dias: 5,
      semanas: 14,
    },
  ),
  pessoa('a3', 'Bruno', 'Capi', 2, {}, { meta: 3, dias: 1, treinouHoje: null, semanas: 1 }),
  pessoa('a4', 'Marcinha', 'Dona Capi', 0, {}, { meta: 3 }),
  pessoa('p1', 'Leo', 'Jubileu', 3, {}, { situacao: 'recebido', ...OCULTO }),
  pessoa('p2', 'Tati', 'Fofa', 1, {}, { situacao: 'enviado', ...OCULTO }),
]

const desafio = (id: string, uid: string, resto: Partial<Desafio>): Desafio => ({
  id,
  uid,
  meu: true,
  semanas: 2,
  inicio: proximaSegunda(hojeISO()),
  aceito: false,
  minhaMeta: null,
  metaAmigo: null,
  meusDias: [],
  diasAmigo: [],
  ...resto,
})

const combinado = (id: string, uid: string, resto: Partial<Combinado>): Combinado => ({
  id,
  uid,
  meu: true,
  data: hojeISO(),
  hora: '19:00',
  onde: null,
  aceito: false,
  osDoisTreinaram: false,
  ...resto,
})

function exemploDeJuntos(cenario: CenarioAmigos): Juntos {
  const hoje = hojeISO()
  const segunda = inicioSemana(hoje)
  if (cenario === 'resultados')
    return {
      desafios: (
        [
          ['a1', 2, 3, 3, [3, 4]],
          ['a2', 4, 3, 5, [5, 5, 5, 2]],
          ['a3', 4, 4, 3, [3, 3, 3, 3]],
          ['a4', 4, 5, 3, [3, 1, 3, 3]],
        ] as [string, number, number, number, number[]][]
      ).map(([uid, semanas, minhaMeta, metaAmigo, diasAmigo]) =>
        desafio(`d-${uid}`, uid, {
          semanas,
          inicio: somarDias(segunda, -7 * semanas),
          aceito: true,
          minhaMeta,
          metaAmigo,
          diasAmigo,
        }),
      ),
      combinados: [],
    }
  if (cenario !== 'juntos') return { desafios: [], combinados: [] }
  return {
    desafios: [
      desafio('d1', 'a1', {
        semanas: 4,
        inicio: somarDias(segunda, -7),
        aceito: true,
        minhaMeta: 3,
        metaAmigo: 4,
        diasAmigo: [4, 3, 0, 0],
      }),
      desafio('d2', 'a3', { meu: false }),
      desafio('d3', 'a4', { semanas: 1 }),
      desafio('d4', 'a2', {
        inicio: somarDias(segunda, -14),
        aceito: true,
        minhaMeta: 3,
        metaAmigo: 5,
        diasAmigo: [5, 5],
      }),
    ],
    combinados: [
      combinado('c1', 'a2', {
        data: somarDias(segunda, 0),
        hora: '07:00',
        aceito: true,
        osDoisTreinaram: true,
      }),
      combinado('c2', 'a1', { onde: 'Smart Fit', aceito: true }),
      combinado('c3', 'a3', { meu: false, data: somarDias(hoje, 1), onde: 'Smart Fit' }),
      combinado('c4', 'a4', { data: somarDias(hoje, 3), hora: '09:30', onde: 'Parque da Cidade' }),
    ],
  }
}

export class AmigosFalsos implements NuvemAmigos {
  cartao: MeuCartao | null
  amigos: Amigo[]
  publicados: CartaoPublico[] = []
  denuncias: { uid: string; motivo: Motivo }[] = []
  offline: boolean
  semSql: boolean
  estado: Juntos
  private presos: Bloqueado[] = []

  constructor(cenario: CenarioAmigos = 'entrada') {
    this.offline = cenario === 'offline'
    this.semSql = cenario === 'sem-sql'
    this.estado = exemploDeJuntos(cenario)
    this.cartao =
      cenario === 'entrada' ? null : { apelido: 'Dan', codigo: 'K7MPX4RW', mostraHoje: true }
    this.amigos = ['lista', 'sem-sql', 'juntos', 'resultados'].includes(cenario)
      ? structuredClone(LISTA)
      : []
  }

  private async rede() {
    if (this.offline) throw new ErroAmigos('rede')
  }

  private achar(uid: string): Amigo {
    const amigo = this.amigos.find((a) => a.uid === uid)
    if (!amigo) throw new ErroAmigos('inexistente')
    return amigo
  }

  async entrar(apelido: string, mostraHoje: boolean) {
    await this.rede()
    this.cartao = { apelido: apelido.trim(), codigo: this.cartao?.codigo ?? 'K7MPX4RW', mostraHoje }
  }

  async sair() {
    await this.rede()
    this.cartao = null
    this.amigos = []
    this.estado = { desafios: [], combinados: [] }
  }

  async meuCartao() {
    await this.rede()
    return this.cartao && { ...this.cartao }
  }

  async trocarCodigo() {
    await this.rede()
    if (this.cartao) this.cartao.codigo = 'B3NTQ8YZ'
    return 'B3NTQ8YZ'
  }

  async publicar(cartao: CartaoPublico) {
    await this.rede()
    this.publicados.push(cartao)
  }

  async lista() {
    await this.rede()
    return structuredClone(this.amigos)
  }

  async convite(codigo: string): Promise<Convite | null> {
    await this.rede()
    if (codigo === this.cartao?.codigo)
      return { situacao: 'eu', apelido: this.cartao.apelido, capi: 'Capi', estagio: 5, visual: {} }
    if (codigo !== 'AMGA2345') return null
    const ja = this.amigos.find((a) => a.uid === 'n1')
    return {
      situacao: ja?.situacao ?? 'nenhuma',
      apelido: 'Carol',
      capi: 'Paçoca',
      estagio: 5,
      visual: { cabeca: 'bone-para-tras' },
    }
  }

  async pedir(codigo: string): Promise<Situacao> {
    await this.rede()
    if (codigo !== 'AMGA2345') throw new ErroAmigos('inexistente')
    this.amigos.push(
      pessoa(
        'n1',
        'Carol',
        'Paçoca',
        5,
        { cabeca: 'bone-para-tras' },
        { situacao: 'enviado', ...OCULTO },
      ),
    )
    return 'enviado'
  }

  async aceitar(uid: string) {
    await this.rede()
    Object.assign(this.achar(uid), { situacao: 'amigo', meta: 4, dias: 2, semanas: 3 })
  }

  async remover(uid: string) {
    await this.rede()
    this.amigos = this.amigos.filter((a) => a.uid !== uid)
    this.estado = {
      desafios: this.estado.desafios.filter((d) => d.uid !== uid),
      combinados: this.estado.combinados.filter((c) => c.uid !== uid),
    }
  }

  async bloquear(uid: string) {
    await this.rede()
    this.presos.push({ uid, apelido: this.achar(uid).apelido })
    await this.remover(uid)
  }

  async desbloquear(uid: string) {
    await this.rede()
    this.presos = this.presos.filter((b) => b.uid !== uid)
  }

  async bloqueados() {
    await this.rede()
    return [...this.presos]
  }

  async denunciar(uid: string, motivo: Motivo) {
    await this.rede()
    this.denuncias.push({ uid, motivo })
  }

  private async redeDeJuntos() {
    await this.rede()
    if (this.semSql) throw new ErroAmigos('sem_juntos')
  }

  private acharEm<T extends { id: string }>(lista: T[], id: string): T {
    const item = lista.find((x) => x.id === id)
    if (!item) throw new ErroAmigos('inexistente')
    return item
  }

  async juntos() {
    await this.redeDeJuntos()
    return structuredClone(this.estado)
  }

  async desafiar(uid: string, semanas: number, hoje: DataISO) {
    await this.redeDeJuntos()
    this.achar(uid)
    const { desafios } = this.estado
    const abertos = desafios.filter(
      (d) => !['terminado', 'vencido'].includes(faseDoDesafio(d, hoje)),
    )
    if (abertos.some((d) => d.uid === uid)) throw new ErroAmigos('repetido')
    if (abertos.length >= 3) throw new ErroAmigos('limite')
    desafios.push(desafio(`novo-${uid}`, uid, { semanas, inicio: proximaSegunda(hoje) }))
  }

  async responderDesafio(id: string, aceita: boolean) {
    await this.redeDeJuntos()
    const d = this.acharEm(this.estado.desafios, id)
    if (aceita) Object.assign(d, { aceito: true, minhaMeta: 3, metaAmigo: 3 })
    else await this.sairDoDesafio(id)
  }

  async sairDoDesafio(id: string) {
    await this.redeDeJuntos()
    const fora = this.acharEm(this.estado.desafios, id)
    this.estado.desafios = this.estado.desafios.filter((d) => d !== fora)
  }

  async combinar(uid: string, novo: NovoCombinado) {
    await this.redeDeJuntos()
    this.achar(uid)
    const { combinados } = this.estado
    if (combinados.some((c) => c.uid === uid && c.data === novo.data))
      throw new ErroAmigos('repetido')
    combinados.push(combinado(`novo-${uid}-${novo.data}`, uid, { ...novo }))
  }

  async responderCombinado(id: string, aceita: boolean) {
    await this.redeDeJuntos()
    const c = this.acharEm(this.estado.combinados, id)
    if (aceita) c.aceito = true
    else await this.cancelarCombinado(id)
  }

  async cancelarCombinado(id: string) {
    await this.redeDeJuntos()
    const fora = this.acharEm(this.estado.combinados, id)
    this.estado.combinados = this.estado.combinados.filter((c) => c !== fora)
  }
}
