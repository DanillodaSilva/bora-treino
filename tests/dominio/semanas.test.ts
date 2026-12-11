import { somarDias } from '@/dominio/datas'
import { semanasSeguidas } from '@/dominio/semanas'

const SEGUNDA = '2026-06-01'

function montar(contagens: number[], atual = 0) {
  const sessoes = contagens.flatMap((dias, semana) =>
    Array.from({ length: dias }, (_, d) => ({
      data: somarDias(SEGUNDA, semana * 7 + d),
      status: 'concluida' as const,
    })),
  )
  const hoje = somarDias(SEGUNDA, contagens.length * 7)
  for (let d = 0; d < atual; d++) {
    sessoes.push({ data: somarDias(hoje, d), status: 'concluida' })
  }
  return semanasSeguidas(sessoes, 3, somarDias(hoje, Math.max(0, atual - 1)))
}

describe('semanas seguidas com escudo', () => {
  it('[3,3,3,3,1,3,0,0] termina com 0 semanas e 0 escudos', () => {
    const r = montar([3, 3, 3, 3, 1, 3, 0, 0])
    expect(r).toMatchObject({ semanas: 0, escudos: 0 })
    expect(r.protegidas).toEqual([somarDias(SEGUNDA, 28)])
  })

  it('8 semanas cumpridas dão 8 semanas e 2 escudos', () => {
    expect(montar(Array(8).fill(3))).toMatchObject({ semanas: 8, escudos: 2 })
  })

  it('8 cumpridas e 1 falha dão 8 semanas, 1 escudo e 1 protegida', () => {
    const r = montar([...Array(8).fill(3), 2])
    expect(r).toMatchObject({ semanas: 8, escudos: 1 })
    expect(r.protegidas).toHaveLength(1)
  })

  it('12 cumpridas guardam no máximo 2 escudos', () => {
    expect(montar(Array(12).fill(3))).toMatchObject({ semanas: 12, escudos: 2 })
  })

  it('passar da meta conta como cumprida', () => {
    expect(montar([4, 5, 3])).toMatchObject({ semanas: 3, escudos: 0 })
  })

  it('a semana atual com 1 de 3 não zera a sequência', () => {
    expect(montar([3, 3, 3], 1)).toMatchObject({
      semanas: 3,
      cumpridaEstaSemana: false,
      diasEstaSemana: 1,
    })
  })

  it('a semana atual cumprida soma', () => {
    expect(montar([3, 3, 3], 3)).toMatchObject({ semanas: 4, cumpridaEstaSemana: true, escudos: 1 })
  })

  it('guarda a maior sequência mesmo depois de zerar', () => {
    expect(montar([3, 3, 3, 3, 3, 0, 0, 0])).toMatchObject({ semanas: 0, maior: 5 })
  })
})
