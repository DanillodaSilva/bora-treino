import { describe, expect, it } from 'vitest'
import {
  avaliarCompra,
  CENARIOS,
  ITENS_COMPRAVEIS,
  ITENS_DA_DUPLA,
  ITENS_DE_MEDALHA,
  ITENS_LOJA,
  itemDaMedalha,
  moedasGastas,
  saldoDaLoja,
  visualValido,
} from '@/dominio/loja'

const concluida = (id: string, data: string) => ({ id, data, status: 'concluida' as const })

describe('loja', () => {
  it('tem 16 itens à venda de 50 a 400 moedas, 7 de medalha, 8 de temporada, 3 da dupla, 8 cenários e ids únicos', () => {
    expect(ITENS_COMPRAVEIS).toHaveLength(16)
    expect(ITENS_DE_MEDALHA).toHaveLength(7)
    expect(CENARIOS).toHaveLength(8)
    expect(ITENS_DA_DUPLA.map((i) => i.desafios)).toEqual([1, 3, 5])
    expect(new Set(ITENS_LOJA.map((i) => i.id)).size).toBe(41)
    const precos = ITENS_COMPRAVEIS.map((i) => i.preco)
    expect(Math.min(...precos)).toBe(50)
    expect(Math.max(...precos)).toBe(400)
  })

  it('soma o preço do que foi comprado, sem contar repetido nem id desconhecido', () => {
    expect(moedasGastas(['faixa-verde', 'faixa-verde', 'coroa', 'xyz'])).toBe(450)
    expect(moedasGastas()).toBe(0)
  })

  it('o saldo é o ganho menos o gasto e pode ficar negativo', () => {
    const sessoes = [concluida('a', '2026-12-01'), concluida('b', '2026-12-02')]
    expect(saldoDaLoja(sessoes, 6, [])).toBe(22)
    expect(saldoDaLoja(sessoes, 6, ['coroa'])).toBe(-378)
    expect(avaliarCompra('faixa-verde', -378)).toBe('sem-saldo')
  })

  it('só aceita comprar item que existe, que ainda não tem e que cabe no saldo', () => {
    expect(avaliarCompra('faixa-verde', 50)).toBe('comprado')
    expect(avaliarCompra('faixa-verde', 49)).toBe('sem-saldo')
    expect(avaliarCompra('faixa-verde', 500, ['faixa-verde'])).toBe('ja-tem')
    expect(avaliarCompra('nada', 500)).toBe('inexistente')
  })

  it('o visual só usa itens comprados e no encaixe certo', () => {
    expect(
      visualValido({ cabeca: 'coroa', rosto: 'faixa-verde', corpo: 'camiseta-azul' }, [
        'coroa',
        'faixa-verde',
      ]),
    ).toEqual({ cabeca: 'coroa' })
  })

  it('cenário só aparece depois de comprado', () => {
    const visual = { cenario: 'cenario-praia' }
    expect(visualValido(visual, ['cenario-praia'])).toEqual(visual)
    expect(visualValido(visual, [])).toEqual({})
  })

  it('item de medalha não soma no gasto e não pode ser comprado', () => {
    expect(moedasGastas(['medalha-ouro', 'coroa'])).toBe(400)
    expect(avaliarCompra('capa-heroi', 99999, [])).toBe('inexistente')
  })

  it('cada medalha que desbloqueia item aponta para o item certo', () => {
    expect(itemDaMedalha('missoes-4')?.id).toBe('capa-heroi')
    expect(itemDaMedalha('semanas-26')?.id).toBe('cenario-estadio')
    expect(itemDaMedalha('treino-1')).toBeUndefined()
  })
})
