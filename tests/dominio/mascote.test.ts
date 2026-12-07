import { semanaAtual, sequencia } from '@/dominio/estatisticas'
import {
  LIMITES,
  calcularMascote,
  estadoDoXp,
  estagioDoXp,
  ganhosPorDia,
  humorDa,
  registroCompleto,
  sessoesComRecorde,
  xpDaSessao,
  type EntradaMascote,
} from '@/dominio/mascote'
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

const serie = (
  sessaoId: string,
  chave: string,
  cargaKg: number | null,
  reps: number | null,
  feita = true,
): R => ({
  sessaoId,
  chave,
  cargaKg,
  reps,
  feita,
})

const series = (sessaoId: string, chave: string, carga: number, n = 3) =>
  Array.from({ length: n }, () => serie(sessaoId, chave, carga, 10))

const treinos135 = [{ dias: [1, 3, 5] as DiaSemana[] }]

function fixture(): EntradaMascote {
  const sessoes: S[] = [
    sessao('a', '2026-11-02'),
    sessao('b', '2026-11-04', { tipo: 'checkin', inicio: null, fim: null }),
    sessao('c', '2026-11-06'),
    sessao('d', '2026-11-09'),
    sessao('e', '2026-11-10', { tipo: 'checkin', inicio: null, fim: null }),
  ]
  return {
    sessoes,
    series: [
      ...series('a', 'supino', 60),
      ...series('c', 'supino', 65),
      ...series('d', 'supino', 60),
    ],
    diasPorSemana: 3,
    treinos: treinos135,
    agora: new Date(2026, 10, 10, 14, 0),
  }
}

describe('calcularMascote com o cenário de duas semanas', () => {
  const entrada = fixture()
  const estado = calcularMascote(entrada)

  it('soma 90 de xp', () => {
    expect(estado.xp).toBe(90)
  })
  it('está no estágio 2, Animada', () => {
    expect(estado.estagio).toBe(2)
    expect(estado.nomeEstagio).toBe('Animada')
  })
  it('calcula xp no estágio e para o próximo', () => {
    expect(estado.xpNoEstagio).toBe(10)
    expect(estado.xpParaProximo).toBe(70)
  })
  it('último ganho é o do dia 10/11', () => {
    expect(estado.ultimoGanho).toBe(10)
  })
  it('humor é orgulhosa porque treinou hoje', () => {
    expect(estado.humor).toBe('orgulhosa')
  })
  it('detalha os ganhos por dia', () => {
    const ganhos = ganhosPorDia(entrada)
    expect(ganhos.map((g) => g.total)).toEqual([15, 10, 40, 15, 10])
    expect(ganhos[2]).toMatchObject({ treino: 10, registro: 5, recorde: 5, meta: 20 })
    expect(ganhos[0].recorde).toBe(0)
    expect(ganhos[3].recorde).toBe(0)
  })
  it('só a sessão de sexta tem recorde', () => {
    expect([...sessoesComRecorde(entrada.sessoes, entrada.series)]).toEqual(['c'])
  })
  it('sequência é 1 e a semana atual tem 2 treinos', () => {
    expect(sequencia(entrada.sessoes, 3, '2026-11-10')).toBe(1)
    expect(semanaAtual(entrada.sessoes, '2026-11-10')).toBe(2)
  })
})

describe('mascote em casos de borda', () => {
  it('duas sessões no mesmo dia contam o dia uma vez', () => {
    const entrada: EntradaMascote = {
      sessoes: [
        sessao('x', '2026-11-02', { tipo: 'checkin', inicio: '2026-11-02T08:00:00', fim: null }),
        sessao('y', '2026-11-02', { tipo: 'checkin', inicio: '2026-11-02T18:00:00', fim: null }),
      ],
      series: [],
      diasPorSemana: 3,
      treinos: treinos135,
      agora: new Date(2026, 10, 10, 14, 0),
    }
    expect(ganhosPorDia(entrada)).toHaveLength(1)
    expect(calcularMascote(entrada).xp).toBe(10)
  })
  it('sessões em andamento não geram xp', () => {
    const entrada = fixture()
    entrada.sessoes = [sessao('z', '2026-11-02', { status: 'em_andamento' })]
    expect(calcularMascote(entrada).xp).toBe(0)
  })
  it('sem sessões o xp é zero no estágio Filhote', () => {
    const entrada = { ...fixture(), sessoes: [], series: [] }
    const estado = calcularMascote(entrada)
    expect(estado.xp).toBe(0)
    expect(estado.nomeEstagio).toBe('Filhote')
    expect(estado.ultimoGanho).toBe(0)
  })
})

describe('registroCompleto', () => {
  const s = sessao('r', '2026-11-02')
  it('exige pelo menos 80% das séries preenchidas e feitas', () => {
    const quatroDeCinco = [...series('r', 'k', 50, 4), serie('r', 'k', 50, 10, false)]
    expect(registroCompleto(s, quatroDeCinco)).toBe(true)
    const tresDeCinco = [
      ...series('r', 'k', 50, 3),
      serie('r', 'k', 50, 10, false),
      serie('r', 'k', 50, 10, false),
    ]
    expect(registroCompleto(s, tresDeCinco)).toBe(false)
  })
  it('check-in nunca é registro completo', () => {
    expect(
      registroCompleto(sessao('r', '2026-11-02', { tipo: 'checkin' }), series('r', 'k', 50)),
    ).toBe(false)
  })
  it('sem séries não é completo', () => {
    expect(registroCompleto(s, [])).toBe(false)
  })
  it('série feita sem carga e sem reps não conta', () => {
    expect(registroCompleto(s, [serie('r', 'k', null, null)])).toBe(false)
  })
})

describe('estágios', () => {
  it('estagioDoXp respeita os limites', () => {
    expect(estagioDoXp(0)).toBe(0)
    expect(estagioDoXp(29)).toBe(0)
    expect(estagioDoXp(30)).toBe(1)
    expect(estagioDoXp(80)).toBe(2)
    expect(estagioDoXp(5000)).toBe(LIMITES.length - 1)
  })
  it('no último estágio não há próximo', () => {
    const e = estadoDoXp(2500)
    expect(e.xpParaProximo).toBeNull()
    expect(e.nomeEstagio).toBe('Titã')
  })
})

describe('humor', () => {
  const base = (): EntradaMascote => ({
    sessoes: [],
    series: [],
    diasPorSemana: 3,
    treinos: treinos135,
    agora: new Date(2026, 10, 10, 14, 0),
  })

  it('dorme às 23h', () => {
    expect(humorDa({ ...base(), agora: new Date(2026, 10, 10, 23, 0) })).toBe('dormindo')
  })
  it('dorme de madrugada', () => {
    expect(humorDa({ ...base(), agora: new Date(2026, 10, 10, 5, 59) })).toBe('dormindo')
  })
  it('fica orgulhosa se treinou hoje', () => {
    const entrada = { ...base(), sessoes: [sessao('h', '2026-11-10')] }
    expect(humorDa(entrada)).toBe('orgulhosa')
  })
  it('comemora até 30 min após o fim', () => {
    const fim = new Date(2026, 10, 10, 13, 40).toISOString()
    const entrada = { ...base(), sessoes: [sessao('h', '2026-11-10', { fim })] }
    expect(humorDa(entrada)).toBe('comemorando')
  })
  it('comemora no limite de 30 min e depois não', () => {
    const limite = new Date(2026, 10, 10, 13, 30).toISOString()
    const passou = new Date(2026, 10, 10, 13, 29).toISOString()
    expect(humorDa({ ...base(), sessoes: [sessao('h', '2026-11-10', { fim: limite })] })).toBe(
      'comemorando',
    )
    expect(humorDa({ ...base(), sessoes: [sessao('h', '2026-11-10', { fim: passou })] })).toBe(
      'orgulhosa',
    )
  })
  it('comemoração vale mesmo de noite', () => {
    const fim = new Date(2026, 10, 10, 22, 50).toISOString()
    const entrada = {
      ...base(),
      agora: new Date(2026, 10, 10, 23, 10),
      sessoes: [sessao('h', '2026-11-10', { fim })],
    }
    expect(humorDa(entrada)).toBe('comemorando')
  })
  it('descansa em dia não planejado', () => {
    expect(humorDa(base())).toBe('descanso')
  })
  it('fica feliz em dia planejado sem treino', () => {
    expect(humorDa({ ...base(), agora: new Date(2026, 10, 11, 14, 0) })).toBe('feliz')
  })
  it('sente saudade com 4+ dias sem treinar e treino planejado no intervalo', () => {
    const entrada = {
      ...base(),
      agora: new Date(2026, 10, 7, 14, 0),
      sessoes: [sessao('h', '2026-11-02')],
    }
    expect(humorDa(entrada)).toBe('saudade')
  })
  it('sem treino planejado no intervalo não sente saudade', () => {
    const entrada = {
      ...base(),
      treinos: [{ dias: [1] as DiaSemana[] }],
      agora: new Date(2026, 10, 6, 14, 0),
      sessoes: [sessao('h', '2026-11-02')],
    }
    expect(humorDa(entrada)).toBe('descanso')
  })
  it('com menos de 4 dias sem treinar não sente saudade', () => {
    const entrada = {
      ...base(),
      agora: new Date(2026, 10, 5, 14, 0),
      sessoes: [sessao('h', '2026-11-02')],
    }
    expect(humorDa(entrada)).toBe('descanso')
  })
})

describe('xpDaSessao', () => {
  it('sexta com recorde e meta vale 40 e mantém o estágio', () => {
    const r = xpDaSessao(fixture(), 'c')
    expect(r.ganho).toBe(40)
    expect(r.antes.xp).toBe(50)
    expect(r.depois.xp).toBe(90)
    expect(r.depois.estagio).toBe(2)
    expect(r.antes.estagio).toBe(1)
  })
  it('segunda sessão do mesmo dia não soma xp', () => {
    const base = fixture()
    const entrada = {
      ...base,
      sessoes: [...base.sessoes, sessao('z', '2026-11-10', { inicio: '2026-11-10T18:00:00' })],
    }
    expect(xpDaSessao(entrada, 'z').ganho).toBe(0)
  })
})
