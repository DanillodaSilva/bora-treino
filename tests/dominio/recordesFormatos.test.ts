import { describe, expect, it } from 'vitest'
import { recordesDaSessao, registroCompleto, sessoesComRecorde } from '@/dominio/mascote'
import { serieConta } from '@/dominio/musculos'
import {
  ehRecorde,
  ehRecordeDoPar,
  historicoPorChave,
  sugestaoTempo,
  textoUltima,
  volumeDaSerie,
} from '@/dominio/progressao'

const corpo = (ajusteKg: number, reps: number, corpoKg = 80) => ({
  corpoKg,
  ajusteKg,
  cargaKg: corpoKg + ajusteKg,
  reps,
})
const tempo = (segundos: number, cargaKg: number | null = null) => ({
  segundos,
  cargaKg,
  reps: null,
})

describe('volumeDaSerie', () => {
  it('peso do corpo conta a carga efetiva', () => {
    expect(volumeDaSerie({ corpoKg: 53.5, ajusteKg: 0, cargaKg: 53.5, reps: 10 })).toBe(535)
  })

  it('soma as quedas', () => {
    const quedas = [
      { cargaKg: 47.5, reps: 8 },
      { cargaKg: 37.5, reps: 6 },
    ]
    expect(volumeDaSerie({ cargaKg: 60, reps: 10, quedas })).toBe(1205)
  })

  it('série por tempo não soma kg', () => {
    expect(volumeDaSerie(tempo(45, 10))).toBe(0)
  })
})

describe('recorde do par', () => {
  it.each([
    ['uma repetição a mais', [corpo(0, 8)], corpo(0, 9), true],
    ['mais lastro', [corpo(0, 8)], corpo(5, 3), true],
    ['mais repetições só com ajuda', [corpo(0, 8)], corpo(-20, 10), false],
    ['melhor que antes com a mesma ajuda', [corpo(0, 8), corpo(-20, 10)], corpo(-20, 12), true],
    ['menos lastro', [corpo(10, 8)], corpo(0, 8), false],
    ['só engordei', [corpo(0, 8, 80)], corpo(0, 8, 84), false],
    ['mais tempo', [tempo(45)], tempo(50), true],
    ['pouco tempo com carga', [tempo(45)], tempo(8, 5), false],
    ['dez segundos com carga', [tempo(45)], tempo(10, 5), true],
    ['primeira vez no formato', [{ cargaKg: 20, reps: 10 }], corpo(0, 8), false],
    ['primeira carga depois do corpo', [corpo(0, 8)], { cargaKg: 20, reps: 10 }, false],
  ])('%s', (_, anteriores, atual, esperado) => {
    expect(ehRecorde(atual, anteriores)).toBe(esperado)
  })

  it('sem nada antes não é recorde', () => {
    expect(ehRecordeDoPar(10, 8, [], 1)).toBe(false)
  })
})

describe('contas que dependem do formato', () => {
  const sessao = (id: string, data: string) => ({
    id,
    data,
    tipo: 'completa' as const,
    status: 'concluida' as const,
    inicio: `${data}T10:00:00.000Z`,
    fim: `${data}T11:00:00.000Z`,
  })
  const sessoes = [sessao('a', '2026-12-01'), sessao('b', '2026-12-03')]
  const base = { chave: 'barra fixa', feita: true, ordem: 0 }

  it('a sessão com recorde de repetições no peso do corpo conta', () => {
    const series = [
      { ...base, sessaoId: 'a', ...corpo(0, 8) },
      { ...base, sessaoId: 'b', ...corpo(0, 9) },
      { ...base, sessaoId: 'b', ...corpo(0, 10), ordem: 1 },
    ]
    expect([...sessoesComRecorde(sessoes, series)]).toEqual(['b'])
    expect(recordesDaSessao('b', sessoes, series)).toEqual([series[2]])
  })

  it('segundos valem como registro completo e como série do músculo', () => {
    const serie = { ...base, sessaoId: 'a', ...tempo(45) }
    expect(registroCompleto(sessoes[0], [serie])).toBe(true)
    const musculo = { ...serie, nomeExercicio: 'Prancha', grupo: 'abdomen' as const }
    expect(serieConta(musculo)).toBe(true)
    expect(serieConta({ ...musculo, segundos: 0 })).toBe(false)
  })

  it('o histórico segue o formato mais recente da chave', () => {
    const series = [
      { ...base, chave: 'prancha', sessaoId: 'a', cargaKg: null, reps: 40 },
      { ...base, chave: 'prancha', sessaoId: 'b', ...tempo(45) },
    ]
    const pontos = historicoPorChave(sessoes, series).get('prancha')!
    expect(pontos).toHaveLength(1)
    expect(pontos[0]).toMatchObject({ sessaoId: 'b', formato: 'tempo', segundos: 45, e1rm: null })
  })

  it('escreve a última vez no formato certo', () => {
    expect(textoUltima([corpo(0, 8), corpo(0, 8), corpo(0, 7)])).toBe('Corpo × 8, 8, 7')
    expect(textoUltima([corpo(10, 6), corpo(10, 6)])).toBe('Corpo +10 kg × 6, 6')
    expect(textoUltima([tempo(45), tempo(75)])).toBe('45 s, 1:15')
    expect(textoUltima([tempo(45, 5)])).toBe('5 kg × 45 s')
  })

  it('sugere mais 5 segundos quando todas chegaram ao alvo', () => {
    const plano = { series: 2, segMin: 30, segMax: 45 }
    const feita = (s: number) => ({ ...tempo(s), feita: true })
    expect(sugestaoTempo([feita(45), feita(45)], plano)?.texto).toBe('Tente 50 s')
    expect(sugestaoTempo([feita(45), feita(44)], plano)).toBeNull()
    expect(sugestaoTempo([feita(45)], plano)).toBeNull()
  })
})
