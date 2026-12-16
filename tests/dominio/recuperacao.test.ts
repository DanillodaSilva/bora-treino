import { describe, expect, it } from 'vitest'
import { hojeISO } from '@/dominio/datas'
import {
  avisoDeCansaco,
  recuperacaoDosMusculos,
  textoDoPronto,
  type SerieRecuperacao,
  type SessaoRecuperacao,
} from '@/dominio/recuperacao'
import type { Grupo } from '@/tipos'

const AGORA = new Date('2026-12-16T12:00')

function treinos(...lista: { horas: number; series: number; grupo?: Grupo; leve?: boolean }[]) {
  const sessoes: SessaoRecuperacao[] = []
  const series: SerieRecuperacao[] = []
  lista.forEach(({ horas, series: n, grupo = 'peito', leve }, i) => {
    const fim = new Date(AGORA.getTime() - horas * 3_600_000)
    sessoes.push({ id: `s${i}`, data: hojeISO(fim), status: 'concluida', fim: fim.toISOString() })
    for (let j = 0; j < n; j++)
      series.push({
        sessaoId: `s${i}`,
        chave: 'x',
        nomeExercicio: 'X',
        grupo,
        cargaKg: 20,
        reps: 10,
        feita: true,
        ...(leve && { leve }),
      })
  })
  return { series, sessoes }
}

const olhar = (
  grupo: 'peito' | 'biceps',
  ...lista: { horas: number; series: number; leve?: boolean }[]
) => {
  const { series, sessoes } = treinos(...lista.map((t) => ({ ...t, grupo })))
  const { descanso, estado } = recuperacaoDosMusculos(series, sessoes, AGORA)[grupo]
  return [descanso, estado]
}

describe('descanso muscular', () => {
  it('segue a tabela da especificação', () => {
    expect(olhar('peito', { horas: 36, series: 8 })).toEqual([50, 'quase'])
    expect(olhar('peito', { horas: 24, series: 8 })).toEqual([33, 'cansado'])
    expect(olhar('biceps', { horas: 24, series: 3 })).toEqual([100, 'descansado'])
    expect(olhar('peito', { horas: 72, series: 12 })).toEqual([80, 'quase'])
    expect(olhar('peito', { horas: 48, series: 8 }, { horas: 24, series: 8 })).toEqual([
      0,
      'cansado',
    ])
  })

  it('o cansaço para em 100% e a hora negativa conta como zero', () => {
    expect(olhar('peito', { horas: 2, series: 8 }, { horas: 10, series: 8 })[0]).toBe(0)
    expect(olhar('peito', { horas: -5, series: 8 })[0]).toBe(0)
  })

  it('série leve vale meia, arredondada para cima', () => {
    expect(olhar('peito', { horas: 36, series: 7, leve: true })).toEqual(
      olhar('peito', { horas: 36, series: 4 }),
    )
  })

  it('treino em andamento não entra', () => {
    const { series, sessoes } = treinos({ horas: 1, series: 8 })
    const aberto = sessoes.map((s) => ({ ...s, status: 'em_andamento' as const }))
    expect(recuperacaoDosMusculos(series, aberto, AGORA).peito.estado).toBe('descansado')
  })

  it('fica pronto na hora cheia seguinte', () => {
    const { series } = treinos({ horas: 0, series: 8 })
    const fim = new Date('2026-12-14T19:00')
    const sessoes: SessaoRecuperacao[] = [
      { id: 's0', data: '2026-12-14', status: 'concluida', fim: fim.toISOString() },
    ]
    const agora = new Date('2026-12-15T10:30')
    const peito = recuperacaoDosMusculos(series, sessoes, agora).peito
    expect(peito.pronto).toEqual(new Date('2026-12-17T12:00'))
    expect(textoDoPronto(peito, agora)).toBe('pronto na quinta')
    expect(textoDoPronto(peito, new Date('2026-12-16T08:00'))).toBe('pronto amanhã à tarde')
    expect(textoDoPronto(peito, new Date('2026-12-17T08:00'))).toBe('pronto hoje à tarde')
  })

  it('avisa o músculo mais cansado do treino do dia', () => {
    const { series, sessoes } = treinos(
      { horas: 24, series: 8 },
      { horas: 24, series: 12, grupo: 'costas' },
    )
    const r = recuperacaoDosMusculos(series, sessoes, AGORA)
    expect(avisoDeCansaco(['peito', 'triceps'], r, '2026-12-16')).toBe(
      'Peito ainda está cansado de ontem.',
    )
    expect(avisoDeCansaco(['peito', 'costas'], r, '2026-12-16')).toBe(
      'Costas ainda estão cansadas de ontem.',
    )
    expect(avisoDeCansaco(['triceps'], r, '2026-12-16')).toBeNull()
  })
})
