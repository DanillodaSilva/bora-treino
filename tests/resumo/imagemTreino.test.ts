import { describe, expect, it } from 'vitest'
import { tituloDoTreino } from '@/dominio/plano'
import {
  blocoDaParte,
  blocosDaImagem,
  textoDoTreino,
  type PartesDaImagem,
  type TreinoDaImagem,
} from '@/resumo/imagemTreino'

const tudo: PartesDaImagem = { duracao: true, series: true, volume: true, recordes: true }
const treino: TreinoDaImagem = {
  data: '2026-12-12',
  titulo: 'Treino A · Peito e tríceps',
  minutos: 58,
  series: 18,
  volumeKg: 8400,
  recordes: [
    { nome: 'Supino reto', texto: '70 kg × 8' },
    { nome: 'Tríceps na corda', texto: '25 kg × 12' },
  ],
}
const textos = (t: TreinoDaImagem, p = tudo) =>
  blocosDaImagem(t, p).map((b) => `${b.valor} ${b.rotulo}`)

describe('imagem do treino', () => {
  it('monta os 4 blocos na ordem', () => {
    expect(textos(treino)).toEqual(['58 min', '18 séries', '8,4 toneladas', '2 recordes'])
  })

  it('mostra quilos abaixo de 1.000 e toneladas daí para cima', () => {
    const volume = (volumeKg: number) => {
      const b = blocoDaParte({ ...treino, volumeKg }, 'volume')
      return b && `${b.valor} ${b.rotulo}`
    }
    expect(volume(840)).toBe('840 kg')
    expect(volume(999.6)).toBe('1 tonelada')
    expect(volume(8400)).toBe('8,4 toneladas')
    expect(volume(0)).toBeNull()
  })

  it('bloco sem valor não aparece, e a chave desligada tira o dela', () => {
    expect(textos({ ...treino, volumeKg: 0, recordes: [] })).toEqual(['58 min', '18 séries'])
    expect(textos(treino, { ...tudo, duracao: false, recordes: false })).toEqual([
      '18 séries',
      '8,4 toneladas',
    ])
    expect(textos({ ...treino, minutos: 0, series: 1, volumeKg: 0, recordes: [] })).toEqual([
      '1 série',
    ])
  })

  it('o texto só cita o que está ligado', () => {
    expect(textoDoTreino(treino, tudo)).toBe('Treino feito no Bora: 18 séries e 8,4 toneladas.')
    expect(textoDoTreino(treino, { ...tudo, volume: false })).toBe(
      'Treino feito no Bora: 18 séries.',
    )
    expect(textoDoTreino(treino, { ...tudo, series: false, volume: false })).toBe(
      'Treino feito no Bora: 58 min.',
    )
    const nada = { duracao: false, series: false, volume: false, recordes: false }
    expect(textoDoTreino(treino, nada)).toBe('Treino feito no Bora.')
  })

  it('junta a letra ao nome sem repetir "Treino"', () => {
    expect(tituloDoTreino('Peito e tríceps', 'A')).toBe('Treino A · Peito e tríceps')
    expect(tituloDoTreino('Treino A', 'A')).toBe('Treino A')
    expect(tituloDoTreino('Corrida')).toBe('Corrida')
  })
})
