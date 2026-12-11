import type { Encaixe, ItensEquipados } from '@/tipos'
import { moedasGanhas, saldoMoedas, type MoedasMissao, type SessaoMoedas } from './moedas'

export type { Encaixe, ItensEquipados }

export interface ItemLoja {
  id: string
  nome: string
  encaixe: Encaixe
  preco: number
  medalha?: string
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
]

export const ITENS_COMPRAVEIS = ITENS_LOJA.filter((i) => !i.medalha)
export const ITENS_DE_MEDALHA = ITENS_LOJA.filter((i) => i.medalha)

export const NOMES_ENCAIXE: Record<Encaixe, string> = {
  cabeca: 'Cabeça',
  rosto: 'Rosto',
  pescoco: 'Pescoço',
  corpo: 'Roupa',
  costas: 'Costas',
  mao: 'Mão',
}

export function itemDaMedalha(medalha: string): ItemLoja | undefined {
  return ITENS_LOJA.find((i) => i.medalha === medalha)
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

export type ResultadoCompra = 'comprado' | 'ja-tem' | 'sem-saldo' | 'inexistente'

export function avaliarCompra(
  id: string,
  saldo: number,
  compras: readonly string[] = [],
): ResultadoCompra {
  const item = itemPorId(id)
  if (!item || item.medalha) return 'inexistente'
  if (compras.includes(id)) return 'ja-tem'
  if (item.preco > saldo) return 'sem-saldo'
  return 'comprado'
}
