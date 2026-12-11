import { humorDa, type EntradaMascote } from '@/dominio/mascote'
import type { DiaSemana } from '@/tipos'

type S = EntradaMascote['sessoes'][number]
type R = EntradaMascote['series'][number]

const sessao = (id: string, data: string, extra: Partial<S> = {}): S => ({
  id,
  data,
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T10:00:00`,
  fim: `${data}T11:00:00`,
  ...extra,
})
const serie = (sessaoId: string, cargaKg: number): R => ({
  sessaoId,
  chave: 'supino',
  cargaKg,
  reps: 10,
  feita: true,
})
const treinos = [{ dias: [1, 3, 5] as DiaSemana[] }]
const quarta15h = new Date(2026, 11, 9, 15, 0)

function entrada(sessoes: S[], series: R[] = [], agora = quarta15h): EntradaMascote {
  return { sessoes, series, diasPorSemana: 3, treinos, agora }
}

const semana = (segunda: string, id: string) =>
  [0, 2, 4].map((d, i) => {
    const data = new Date(`${segunda}T12:00:00`)
    data.setDate(data.getDate() + d)
    const iso = `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`
    return sessao(`${id}${i}`, iso)
  })

describe('humores novos', () => {
  const dezMin = new Date(2026, 11, 9, 14, 50).toISOString()

  it('recorde quando a sessão de há 10 min teve recorde', () => {
    const sessoes = [sessao('a', '2026-12-07'), sessao('b', '2026-12-09', { fim: dezMin })]
    expect(humorDa(entrada(sessoes, [serie('a', 60), serie('b', 70)]))).toBe('recorde')
  })

  it('comemorando quando a sessão de há 10 min não teve recorde', () => {
    const sessoes = [sessao('a', '2026-12-07'), sessao('b', '2026-12-09', { fim: dezMin })]
    expect(humorDa(entrada(sessoes, [serie('a', 60), serie('b', 50)]))).toBe('comemorando')
  })

  it('dormindo às 23h mesmo com treino hoje', () => {
    const sessoes = [sessao('a', '2026-12-09')]
    expect(humorDa(entrada(sessoes, [], new Date(2026, 11, 9, 23, 0)))).toBe('dormindo')
  })

  it('voltou: treino hoje depois de 5 dias sem treino com dia planejado no meio', () => {
    const sessoes = [sessao('a', '2026-12-03'), sessao('b', '2026-12-09')]
    expect(humorDa(entrada(sessoes))).toBe('voltou')
  })

  it('orgulhosa: treino hoje e anteontem', () => {
    const sessoes = [sessao('a', '2026-12-07'), sessao('b', '2026-12-09')]
    expect(humorDa(entrada(sessoes))).toBe('orgulhosa')
  })

  it('embalada: dia de treino sem treinar, com 3 semanas seguidas', () => {
    const sessoes = [
      ...semana('2026-11-16', 'x'),
      ...semana('2026-11-23', 'y'),
      ...semana('2026-11-30', 'z'),
      sessao('h', '2026-12-07'),
    ]
    expect(humorDa(entrada(sessoes))).toBe('embalada')
  })

  it('feliz: dia de treino sem treinar, com 2 semanas seguidas', () => {
    const sessoes = [
      ...semana('2026-11-23', 'y'),
      ...semana('2026-11-30', 'z'),
      sessao('h', '2026-12-07'),
    ]
    expect(humorDa(entrada(sessoes))).toBe('feliz')
  })
})
