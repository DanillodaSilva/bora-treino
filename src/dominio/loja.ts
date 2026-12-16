import type { DataISO, Encaixe, ItensEquipados } from '@/tipos'
import { hojeISO } from './datas'
import { diasTreinados, type SessaoBase } from './estatisticas'
import { moedasGanhas, saldoMoedas, type MoedasMissao, type SessaoMoedas } from './moedas'
import { diasNaTemporada, temporadaEm, type IdTemporada } from './temporadas'

export type { Encaixe, ItensEquipados }

export interface ItemLoja {
  id: string
  nome: string
  encaixe: Encaixe
  preco: number
  medalha?: string
  temporada?: IdTemporada
  diasTreino?: number
  desafios?: number
}

export const ITENS_LOJA: ItemLoja[] = [
  { id: 'faixa-verde', nome: 'Faixa verde', encaixe: 'cabeca', preco: 50 },
  { id: 'garrafinha', nome: 'Garrafinha', encaixe: 'mao', preco: 60 },
  { id: 'bone-vermelho', nome: 'Boné vermelho', encaixe: 'cabeca', preco: 80 },
  { id: 'regata-branca', nome: 'Regata branca', encaixe: 'corpo', preco: 90 },
  { id: 'oculos-escuros', nome: 'Óculos escuros', encaixe: 'rosto', preco: 100 },
  { id: 'camiseta-azul', nome: 'Camiseta azul', encaixe: 'corpo', preco: 120 },
  { id: 'bone-para-tras', nome: 'Boné para trás', encaixe: 'cabeca', preco: 140 },
  { id: 'oculos-esporte', nome: 'Óculos esportivos', encaixe: 'rosto', preco: 160 },
  { id: 'fone', nome: 'Fone de ouvido', encaixe: 'pescoco', preco: 180 },
  { id: 'camiseta-bora', nome: 'Camiseta do Bora', encaixe: 'corpo', preco: 200 },
  { id: 'mochila', nome: 'Mochila', encaixe: 'costas', preco: 240 },
  { id: 'coroa', nome: 'Coroa', encaixe: 'cabeca', preco: 400 },
  { id: 'munhequeira', nome: 'Munhequeira', encaixe: 'mao', preco: 70 },
  { id: 'viseira', nome: 'Viseira', encaixe: 'cabeca', preco: 110 },
  { id: 'corrente', nome: 'Corrente', encaixe: 'pescoco', preco: 150 },
  { id: 'jaqueta', nome: 'Jaqueta do Bora', encaixe: 'corpo', preco: 260 },
  {
    id: 'medalha-ouro',
    nome: 'Medalha de ouro',
    encaixe: 'pescoco',
    preco: 0,
    medalha: 'treino-100',
  },
  {
    id: 'faixa-campea',
    nome: 'Faixa de campeã',
    encaixe: 'corpo',
    preco: 0,
    medalha: 'semanas-12',
  },
  {
    id: 'capacete-viking',
    nome: 'Capacete viking',
    encaixe: 'cabeca',
    preco: 0,
    medalha: 'recorde-50',
  },
  { id: 'halter-ouro', nome: 'Halter de ouro', encaixe: 'mao', preco: 0, medalha: 'dez-toneladas' },
  { id: 'capa-heroi', nome: 'Capa de herói', encaixe: 'costas', preco: 0, medalha: 'missoes-4' },
  { id: 'oculos-neon', nome: 'Óculos neon', encaixe: 'rosto', preco: 0, medalha: 'tita' },
  { id: 'cenario-parque', nome: 'Parque', encaixe: 'cenario', preco: 120 },
  { id: 'cenario-academia', nome: 'Academia', encaixe: 'cenario', preco: 150 },
  { id: 'cenario-praia', nome: 'Praia', encaixe: 'cenario', preco: 180 },
  { id: 'cenario-lago', nome: 'Lago', encaixe: 'cenario', preco: 200 },
  { id: 'cenario-montanha', nome: 'Montanha', encaixe: 'cenario', preco: 250 },
  { id: 'cenario-cidade', nome: 'Cidade à noite', encaixe: 'cenario', preco: 300 },
  { id: 'cenario-espaco', nome: 'Espaço', encaixe: 'cenario', preco: 400 },
  {
    id: 'cenario-estadio',
    nome: 'Estádio',
    encaixe: 'cenario',
    preco: 0,
    medalha: 'semanas-26',
  },
  {
    id: 'mascara-carnaval',
    nome: 'Máscara de Carnaval',
    encaixe: 'rosto',
    preco: 0,
    temporada: 'carnaval',
    diasTreino: 4,
  },
  {
    id: 'serpentina',
    nome: 'Colar de serpentina',
    encaixe: 'pescoco',
    preco: 150,
    temporada: 'carnaval',
  },
  {
    id: 'chapeu-palha',
    nome: 'Chapéu de palha',
    encaixe: 'cabeca',
    preco: 0,
    temporada: 'sao-joao',
    diasTreino: 8,
  },
  {
    id: 'camisa-xadrez',
    nome: 'Camisa xadrez',
    encaixe: 'corpo',
    preco: 180,
    temporada: 'sao-joao',
  },
  {
    id: 'chapeu-bruxa',
    nome: 'Chapéu de bruxa',
    encaixe: 'cabeca',
    preco: 0,
    temporada: 'halloween',
    diasTreino: 4,
  },
  {
    id: 'capa-vampiro',
    nome: 'Capa de vampiro',
    encaixe: 'costas',
    preco: 200,
    temporada: 'halloween',
  },
  {
    id: 'gorro-noel',
    nome: 'Gorro de Natal',
    encaixe: 'cabeca',
    preco: 0,
    temporada: 'natal',
    diasTreino: 8,
  },
  { id: 'cachecol', nome: 'Cachecol', encaixe: 'pescoco', preco: 150, temporada: 'natal' },
  { id: 'luvas-dupla', nome: 'Luvas da dupla', encaixe: 'mao', preco: 0, desafios: 1 },
  { id: 'bandeira-dupla', nome: 'Bandeira da dupla', encaixe: 'costas', preco: 0, desafios: 3 },
  { id: 'cenario-podio', nome: 'Pódio', encaixe: 'cenario', preco: 0, desafios: 5 },
]

export const ITENS_COMPRAVEIS = ITENS_LOJA.filter(
  (i) => !i.medalha && !i.temporada && !i.desafios && i.encaixe !== 'cenario',
)
export const CENARIOS = ITENS_LOJA.filter((i) => i.encaixe === 'cenario' && !i.desafios)
export const ITENS_DE_MEDALHA = ITENS_LOJA.filter((i) => i.medalha)
export const ITENS_DE_TEMPORADA = ITENS_LOJA.filter((i) => i.temporada)
export const ITENS_DA_DUPLA = ITENS_LOJA.filter((i) => i.desafios)

export const NOMES_ENCAIXE: Record<Encaixe, string> = {
  cabeca: 'Cabeça',
  rosto: 'Rosto',
  pescoco: 'Pescoço',
  corpo: 'Roupa',
  costas: 'Costas',
  mao: 'Mão',
  cenario: 'Cenário',
}

export function itemDaMedalha(medalha: string): ItemLoja | undefined {
  return ITENS_LOJA.find((i) => i.medalha === medalha)
}

export function nomeComTipo(item: ItemLoja): string {
  return item.encaixe === 'cenario' ? `cenário ${item.nome}` : item.nome
}

export function itensDaTemporada(temporada: IdTemporada): ItemLoja[] {
  return ITENS_LOJA.filter((i) => i.temporada === temporada)
}

export function podePegar(
  item: ItemLoja,
  sessoes: SessaoBase[],
  hoje: DataISO,
  desafiosCumpridos: readonly string[] = [],
): boolean {
  if (item.desafios) return new Set(desafiosCumpridos).size >= item.desafios
  if (!item.temporada || !item.diasTreino) return false
  return diasNaTemporada(item.temporada, diasTreinados(sessoes), hoje) >= item.diasTreino
}

export function itemPorId(id: string | undefined): ItemLoja | undefined {
  return ITENS_LOJA.find((i) => i.id === id)
}

export function moedasGastas(compras: readonly string[] = []): number {
  return [...new Set(compras)].reduce((s, id) => {
    const item = itemPorId(id)
    return item && !item.medalha ? s + item.preco : s
  }, 0)
}

export function saldoDaLoja(
  sessoes: SessaoMoedas[],
  diasPorSemana: number,
  compras: readonly string[] = [],
  missoes: readonly MoedasMissao[] = [],
): number {
  return saldoMoedas(moedasGanhas(sessoes, diasPorSemana, missoes), moedasGastas(compras))
}

export function visualValido(
  visual: ItensEquipados = {},
  compras: readonly string[] = [],
): ItensEquipados {
  const final: ItensEquipados = {}
  for (const [encaixe, id] of Object.entries(visual) as [Encaixe, string | undefined][]) {
    const item = itemPorId(id)
    if (item && item.encaixe === encaixe && compras.includes(item.id)) final[encaixe] = item.id
  }
  return final
}

export type ResultadoCompra =
  'comprado' | 'ja-tem' | 'sem-saldo' | 'inexistente' | 'fora-da-temporada'

export function avaliarCompra(
  id: string,
  saldo: number,
  compras: readonly string[] = [],
  hoje: DataISO = hojeISO(),
): ResultadoCompra {
  const item = itemPorId(id)
  if (!item || item.medalha || item.diasTreino || item.desafios) return 'inexistente'
  if (compras.includes(id)) return 'ja-tem'
  if (item.temporada && temporadaEm(hoje)?.id !== item.temporada) return 'fora-da-temporada'
  if (item.preco > saldo) return 'sem-saldo'
  return 'comprado'
}
