import { describe, expect, it } from 'vitest'
import { somarDias } from '@/dominio/datas'
import { calcularMedalhas, type EntradaMedalhas, MEDALHAS } from '@/dominio/medalhas'

type SessaoM = EntradaMedalhas['sessoes'][number]

function sessao(data: string, i: number, hora = '10:00'): SessaoM {
  return {
    id: `s${i}`,
    data,
    tipo: 'completa',
    status: 'concluida',
    inicio: `${data}T${hora}:00`,
    fim: `${data}T11:00:00`,
  }
}

function entrada(extra: Partial<EntradaMedalhas> = {}): EntradaMedalhas {
  return {
    sessoes: [],
    series: [],
    pesagens: [],
    diasPorSemana: 3,
    hoje: '2026-12-10',
    missoes: [],
    xpPorDia: [],
    ...extra,
  }
}

const estado = (e: EntradaMedalhas, id: string) => calcularMedalhas(e).find((m) => m.id === id)!

describe('medalhas', () => {
  it('são 21, com ids únicos', () => {
    expect(MEDALHAS).toHaveLength(21)
    expect(new Set(MEDALHAS.map((m) => m.id)).size).toBe(21)
  })

  it('37 sessões conquistam treino-10 e deixam treino-50 em 37/50', () => {
    const sessoes = Array.from({ length: 37 }, (_, i) => sessao(somarDias('2026-09-01', i), i))
    const e = entrada({ sessoes })
    expect(estado(e, 'treino-10')).toMatchObject({ conquistada: true, conquistadaEm: '2026-09-10' })
    expect(estado(e, 'treino-50')).toMatchObject({ conquistada: false, atual: 37, alvo: 50 })
  })

  it('1.000 kg num mês (10 séries de 50 kg × 2) conquista tonelada', () => {
    const series = Array.from({ length: 10 }, () => ({
      sessaoId: 's0',
      chave: 'agachamento',
      cargaKg: 50,
      reps: 2,
      feita: true,
    }))
    const e = entrada({ sessoes: [sessao('2026-12-02', 0)], series })
    expect(estado(e, 'tonelada')).toMatchObject({ conquistada: true, conquistadaEm: '2026-12-02' })
  })

  it('madrugador vale com início às 06:59 e não às 07:00', () => {
    expect(
      estado(entrada({ sessoes: [sessao('2026-12-02', 0, '06:59')] }), 'madrugador').conquistada,
    ).toBe(true)
    expect(
      estado(entrada({ sessoes: [sessao('2026-12-02', 0, '07:00')] }), 'madrugador').conquistada,
    ).toBe(false)
  })

  it('4 semanas seguidas continuam conquistadas depois que a sequência zera', () => {
    const sessoes: SessaoM[] = []
    let i = 0
    for (let s = 0; s < 4; s++)
      for (let d = 0; d < 3; d++) sessoes.push(sessao(somarDias('2026-09-07', s * 7 + d), i++))
    const e = entrada({ sessoes, hoje: '2026-12-10' })
    expect(estado(e, 'semanas-4')).toMatchObject({ conquistada: true, conquistadaEm: '2026-09-30' })
  })

  it('semana perfeita só conta a partir das semanas com missões', () => {
    const e = entrada({
      missoes: [{ inicio: '2026-12-07', missoes: [], todas: true, todasEm: '2026-12-09' }],
    })
    expect(estado(e, 'missoes-1')).toMatchObject({ conquistada: true, conquistadaEm: '2026-12-09' })
    expect(estado(entrada(), 'missoes-1').conquistada).toBe(false)
  })
})
