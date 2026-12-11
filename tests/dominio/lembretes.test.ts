import { describe, expect, it } from 'vitest'
import {
  agendaDeLembretes,
  diasDaFicha,
  ID_PRIMEIRO_LEMBRETE,
  IDS_LEMBRETES,
  JANELA_DIAS,
  lerHora,
  textoDoLembrete,
} from '@/dominio/lembretes'
import type { DiaSemana } from '@/tipos'

const treinos = [
  { letra: 'A', nome: 'Peito e tríceps', dias: [1, 4] as DiaSemana[], ordem: 0 },
  { letra: 'B', nome: 'Costas e bíceps', dias: [2, 5] as DiaSemana[], ordem: 1 },
]

const base = {
  hora: '18:00',
  dias: [1, 2, 4, 5] as DiaSemana[],
  treinos,
  sessoes: [],
  nome: 'Dan Silva',
  nomeCapi: 'Capi',
  agora: new Date(2026, 11, 14, 9, 0),
}

describe('lembretes', () => {
  it('agenda um por dia marcado numa janela de 14 dias', () => {
    const lista = agendaDeLembretes(base)
    expect(lista).toHaveLength(8)
    expect(lista.every((l) => l.em.getHours() === 18 && l.em.getMinutes() === 0)).toBe(true)
    expect(lista[0].em).toEqual(new Date(2026, 11, 14, 18, 0))
    const ultimo = new Date(2026, 11, 14 + JANELA_DIAS - 1, 23, 59)
    expect(lista.every((l) => l.em <= ultimo)).toBe(true)
    expect(lista.map((l) => l.id)).toEqual(lista.map((_, i) => ID_PRIMEIRO_LEMBRETE + i))
    expect(lista.every((l) => IDS_LEMBRETES.includes(l.id))).toBe(true)
  })

  it('o texto fala do treino do dia e da Capi', () => {
    const [segunda, terca] = agendaDeLembretes(base)
    expect(segunda.titulo).toBe('Bora, Dan?')
    expect(segunda.corpo).toBe('Hoje é dia de Treino A · Peito e tríceps. A Capi tá te esperando.')
    expect(terca.corpo).toBe('Hoje é dia de Treino B · Costas e bíceps. A Capi tá te esperando.')
    expect(textoDoLembrete(null, '', '').titulo).toBe('Bora treinar?')
    expect(textoDoLembrete(null, '', 'Bolota').corpo).toBe(
      'Hoje é dia de treinar. A Bolota tá te esperando.',
    )
  })

  it('pula hoje se já treinou, se o treino está aberto ou se a hora passou', () => {
    const feito = agendaDeLembretes({
      ...base,
      sessoes: [{ data: '2026-12-14', status: 'concluida' }],
    })
    expect(feito[0].em.getDate()).toBe(15)
    const aberto = agendaDeLembretes({
      ...base,
      sessoes: [{ data: '2026-12-14', status: 'em_andamento' }],
    })
    expect(aberto[0].em.getDate()).toBe(15)
    const tarde = agendaDeLembretes({ ...base, agora: new Date(2026, 11, 14, 19, 0) })
    expect(tarde[0].em.getDate()).toBe(15)
  })

  it('sem dias marcados não agenda nada', () => {
    expect(agendaDeLembretes({ ...base, dias: [] })).toEqual([])
  })

  it('os dias da ficha e a hora inválida', () => {
    expect(diasDaFicha(treinos)).toEqual([1, 2, 4, 5])
    expect(lerHora('07:30')).toEqual({ h: 7, m: 30 })
    expect(lerHora('25:00')).toEqual({ h: 18, m: 0 })
    expect(lerHora('')).toEqual({ h: 18, m: 0 })
  })
})
