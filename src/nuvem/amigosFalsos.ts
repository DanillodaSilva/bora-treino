import type { Amigo, CartaoPublico, Convite, MeuCartao, Motivo, Situacao } from '@/dominio/amigos'
import { type Bloqueado, ErroAmigos, type NuvemAmigos } from './amigos'

export type CenarioAmigos = 'entrada' | 'vazio' | 'lista' | 'offline'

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

export class AmigosFalsos implements NuvemAmigos {
  cartao: MeuCartao | null
  amigos: Amigo[]
  publicados: CartaoPublico[] = []
  denuncias: { uid: string; motivo: Motivo }[] = []
  offline: boolean
  private presos: Bloqueado[] = []

  constructor(cenario: CenarioAmigos = 'entrada') {
    this.offline = cenario === 'offline'
    this.cartao =
      cenario === 'entrada' ? null : { apelido: 'Dan', codigo: 'K7MPX4RW', mostraHoje: true }
    this.amigos = cenario === 'lista' ? structuredClone(LISTA) : []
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
}
