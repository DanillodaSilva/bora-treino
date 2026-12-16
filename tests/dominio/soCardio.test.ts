import { describe, expect, it } from 'vitest'
import { NOME_SO_CARDIO, soCardio } from '@/dominio/cardio'
import { treinoPerdido } from '@/dominio/encaixe'
import { agendaDeLembretes } from '@/dominio/lembretes'
import { montarRelatorio } from '@/dominio/relatorio'
import { montarDadosWidget } from '@/dominio/widget'
import type { DiaSemana, Sessao } from '@/tipos'
import { entrada } from './montarRelatorio'

const HOJE = '2026-12-14'

const treinos = [
  {
    id: 'a',
    fichaId: 'f',
    letra: 'A',
    nome: 'Peito e tríceps',
    dias: [1] as DiaSemana[],
    ordem: 0,
  },
]

const cardio: Sessao = {
  id: 'c',
  data: HOJE,
  treinoId: null,
  nomeTreino: NOME_SO_CARDIO,
  tipo: 'checkin',
  status: 'concluida',
  inicio: null,
  fim: null,
  sensacao: null,
  notas: null,
  cardioMin: 20,
  cardios: [{ id: 'x', tipo: 'esteira', minutos: 20, distanciaKm: null }],
}
const presenca: Sessao = { ...cardio, nomeTreino: 'Treino', cardioMin: null, cardios: undefined }

describe('só cardio não fecha o treino do dia', () => {
  it('é diferente da presença', () => {
    expect(soCardio(cardio)).toBe(true)
    expect(soCardio(presenca)).toBe(false)
  })

  it('o widget continua mostrando o treino', () => {
    const widget = (s: Sessao) =>
      montarDadosWidget({ treinos, sessoes: [s], diasPorSemana: 1, hoje: HOJE, capiPng: '' })
    expect(widget(cardio).feitoEm).toEqual([])
    expect(widget(presenca).feitoEm).toEqual([HOJE])
  })

  it('o lembrete de hoje continua marcado', () => {
    const primeiro = (s: Sessao) =>
      agendaDeLembretes({
        hora: '18:00',
        dias: [1],
        treinos,
        sessoes: [s],
        nome: 'Ana',
        nomeCapi: 'Capi',
        agora: new Date(2026, 11, 14, 9, 0),
      })[0].em
    expect(primeiro(cardio)).toEqual(new Date(2026, 11, 14, 18, 0))
    expect(primeiro(presenca)).toEqual(new Date(2026, 11, 21, 18, 0))
  })

  it('o treino de ontem ainda pode ser encaixado', () => {
    const perdido = (s: Sessao) =>
      treinoPerdido({
        treinos,
        exercicios: { a: [] },
        sessoes: [s],
        diasPorSemana: 1,
        hoje: '2026-12-15',
      })
    expect(perdido(cardio)?.de).toBe(HOJE)
    expect(perdido(presenca)).toBeNull()
  })

  it('o relatório conta o dia como falta de treino', () => {
    const faltas = (s: Sessao) =>
      montarRelatorio(entrada({ sessoes: [{ ...s, data: '2027-02-03' }] })).faltas.map(
        (f) => f.data,
      )
    expect(faltas(cardio)).toContain('2027-02-03')
    expect(faltas(presenca)).not.toContain('2027-02-03')
  })
})
