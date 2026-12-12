import { describe, expect, it } from 'vitest'
import { somarDias } from '@/dominio/datas'
import { avaliarCompra, itemPorId, itensDaTemporada, moedasGastas, podePegar } from '@/dominio/loja'
import { diasNaTemporada, pascoa, proximaTemporada, temporadaEm } from '@/dominio/temporadas'

const dias = (inicio: string, n: number) =>
  Array.from({ length: n }, (_, i) => somarDias(inicio, i))
const feitos = (datas: string[]) => datas.map((data) => ({ data, status: 'concluida' as const }))

describe('datas das temporadas', () => {
  it('calcula a Páscoa', () => {
    expect([2026, 2027, 2028, 2029].map(pascoa)).toEqual([
      '2026-04-05',
      '2027-03-28',
      '2028-04-16',
      '2029-04-01',
    ])
  })

  it('acha a janela do Carnaval, inclusive em ano bissexto', () => {
    expect(temporadaEm('2027-02-09')).toMatchObject({ inicio: '2027-01-29', fim: '2027-02-14' })
    expect(temporadaEm('2028-02-29')).toMatchObject({ inicio: '2028-02-18', fim: '2028-03-05' })
  })

  it('o Natal atravessa a virada do ano na mesma edição', () => {
    expect(temporadaEm('2026-12-07')).toBeNull()
    expect(temporadaEm('2026-12-08')).toMatchObject({ id: 'natal', edicao: 2026 })
    expect(temporadaEm('2027-01-06')).toMatchObject({ id: 'natal', edicao: 2026 })
    expect(temporadaEm('2027-01-07')).toBeNull()
  })

  it('diz qual é a próxima', () => {
    expect(proximaTemporada('2027-01-07')).toMatchObject({ id: 'carnaval', inicio: '2027-01-29' })
    expect(proximaTemporada('2026-12-12')).toMatchObject({ id: 'carnaval', edicao: 2027 })
    expect(proximaTemporada('2026-07-10').id).toBe('halloween')
  })
})

describe('itens de temporada', () => {
  const gorro = itemPorId('gorro-noel')!

  it('são 2 por temporada, um de treino e um de moedas', () => {
    for (const t of ['carnaval', 'sao-joao', 'halloween', 'natal'] as const) {
      const itens = itensDaTemporada(t)
      expect(itens.filter((i) => i.diasTreino && i.preco === 0)).toHaveLength(1)
      expect(itens.filter((i) => !i.diasTreino && i.preco > 0)).toHaveLength(1)
    }
  })

  it('junta dezembro e janeiro e vale depois que a janela acabou', () => {
    const datas = [...dias('2026-12-20', 5), ...dias('2027-01-02', 3)]
    expect(podePegar(gorro, feitos(datas), '2027-01-06')).toBe(true)
    expect(podePegar(gorro, feitos(datas), '2027-07-01')).toBe(true)
    expect(podePegar(gorro, feitos(datas.slice(1)), '2027-01-06')).toBe(false)
  })

  it('dois treinos no mesmo dia contam 1 e edições não se somam', () => {
    expect(diasNaTemporada('natal', ['2026-12-10', '2026-12-10'], '2026-12-12')).toBe(1)
    const duas = [...dias('2027-10-20', 4), ...dias('2028-10-20', 4)]
    expect(diasNaTemporada('halloween', duas, '2028-12-01')).toBe(4)
  })

  it('só vende dentro da janela, e o gasto continua contando depois', () => {
    expect(avaliarCompra('cachecol', 500, [], '2026-12-10')).toBe('comprado')
    expect(avaliarCompra('cachecol', 500, [], '2026-07-10')).toBe('fora-da-temporada')
    expect(avaliarCompra('cachecol', 500, ['cachecol'], '2026-07-10')).toBe('ja-tem')
    expect(avaliarCompra('gorro-noel', 500, [], '2026-12-10')).toBe('inexistente')
    expect(moedasGastas(['cachecol', 'gorro-noel'])).toBe(150)
  })
})
