import { describe, expect, it } from 'vitest'
import {
  dataDaFotoVale,
  fotosPorMes,
  parDaPose,
  pesoMaisProximo,
  posesParaComparar,
  tamanhoReduzido,
  textoDoPeso,
  textoEntreDatas,
} from '@/dominio/fotos'
import type { Foto, Pesagem, Pose } from '@/tipos'

const foto = (id: string, data: string, pose: Pose = 'frente', criadaEm = data): Foto => ({
  id,
  conta: 'ana',
  data,
  pose,
  largura: 1200,
  altura: 1600,
  criadaEm,
})
const pesagem = (data: string, pesoKg: number): Pesagem => ({
  id: data,
  data,
  pesoKg,
  cinturaCm: null,
  nota: null,
})

describe('tamanho da foto', () => {
  it.each([
    [4000, 3000, 1600, 1200],
    [3000, 4000, 1200, 1600],
    [1000, 800, 1000, 800],
  ])('%i × %i vira %i × %i', (l, a, largura, altura) => {
    expect(tamanhoReduzido(l, a, 1600)).toEqual({ largura, altura })
  })
})

it('a data vai de 10 anos atrás até hoje', () => {
  expect(dataDaFotoVale('2017-02-03', '2027-02-03')).toBe(true)
  expect(dataDaFotoVale('2017-02-02', '2027-02-03')).toBe(false)
  expect(dataDaFotoVale('2027-02-04', '2027-02-03')).toBe(false)
  expect(dataDaFotoVale('', '2027-02-03')).toBe(false)
})

it('o peso vem da pesagem mais próxima, até 7 dias', () => {
  expect(pesoMaisProximo([pesagem('2027-01-29', 80)], '2027-02-03')?.pesoKg).toBe(80)
  expect(pesoMaisProximo([pesagem('2027-01-25', 80)], '2027-02-03')).toBeNull()
  const varias = [pesagem('2027-01-30', 80), pesagem('2027-02-04', 79.4)]
  expect(textoDoPeso(varias, '2027-02-03')).toBe('79,4 kg em 4/2')
  expect(textoDoPeso(varias, '2027-02-04')).toBe('79,4 kg')
  expect(textoDoPeso([], '2027-02-04')).toBeNull()
})

it('agrupa por mês, das mais novas para as mais antigas', () => {
  const lista = [foto('a', '2026-11-05'), foto('b', '2027-02-03'), foto('c', '2027-02-20')]
  expect(fotosPorMes(lista).map((m) => [m.mes, m.fotos.map((f) => f.id)])).toEqual([
    ['2027-02-01', ['c', 'b']],
    ['2026-11-01', ['a']],
  ])
})

it('compara a mais antiga com a mais nova da mesma pose', () => {
  const lista = [
    foto('b', '2027-01-03'),
    foto('a', '2026-11-05'),
    foto('c', '2027-03-03'),
    foto('d', '2027-03-03', 'lado'),
  ]
  expect(posesParaComparar(lista)).toEqual(['frente'])
  expect(parDaPose(lista, 'frente')?.map((f) => f.id)).toEqual(['a', 'c'])
  expect(parDaPose(lista, 'lado')).toBeNull()
  expect(textoEntreDatas('2026-11-05', '2027-03-03')).toBe('118 dias entre elas')
  expect(textoEntreDatas('2027-03-03', '2027-03-02')).toBe('1 dia entre elas')
  expect(textoEntreDatas('2027-03-03', '2027-03-03')).toBe('No mesmo dia')
})
