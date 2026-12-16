import { describe, expect, it } from 'vitest'
import { montarRelatorio, periodoDe, type EntradaRelatorio } from '@/dominio/relatorio'
import type { Pesagem, TrocaDeDia } from '@/tipos'
import { entrada, perfil, plano, series, sessao } from './montarRelatorio'

const BLUEFIT = '22222222-2222-4222-8222-222222222222'
const relatorio = (parcial: Partial<EntradaRelatorio>) => montarRelatorio(entrada(parcial))

describe('evolução das cargas', () => {
  const sessoes = [sessao('antes', '2027-01-27'), sessao('agora', '2027-02-03')]
  const comparar = (
    antes: Parameters<typeof series>[2],
    agora: Parameters<typeof series>[2],
    extra: Partial<EntradaRelatorio> = {},
  ) =>
    relatorio({
      sessoes,
      series: [...series('antes', 'Supino reto', antes), ...series('agora', 'Supino reto', agora)],
      ...extra,
    }).evolucao

  it('compara a melhor série pelo 1RM estimado', () => {
    expect(comparar([[80, 8]], [[82.5, 8]])).toEqual([
      {
        linha: 'supino reto',
        nome: 'Supino reto',
        anterior: '80 kg × 8',
        atual: '82,5 kg × 8',
        diferenca: '+3 kg (+3%)',
        umRm: 104.5,
        recorde: true,
        parado: false,
      },
    ])
    expect(comparar([[80, 8]], [[77.5, 8]])[0]).toMatchObject({
      diferenca: '−3,5 kg (−3,4%)',
      recorde: false,
    })
    expect(comparar([[80, 8]], [[80, 8]])[0].diferenca).toBe('igual')
  })

  it('diz "primeira vez" e deixa de fora o que não foi feito no período', () => {
    expect(comparar([], [[40, 10]])[0]).toMatchObject({
      anterior: null,
      diferenca: 'primeira vez',
      recorde: false,
    })
    expect(comparar([[40, 10]], [])).toEqual([])
  })

  it('ignora a semana leve', () => {
    expect(comparar([[80, 8]], [{ cargaKg: 70, reps: 8, leve: true }])).toEqual([])
  })

  it('usa repetições no peso do corpo, segundos no tempo e placas nas placas', () => {
    const corpo = (reps: number, ajusteKg = 0) => ({ cargaKg: 80, corpoKg: 80, ajusteKg, reps })
    expect(comparar([corpo(8)], [corpo(10)])[0]).toMatchObject({
      anterior: 'Corpo × 8',
      diferenca: '+2 reps',
      umRm: null,
    })
    expect(comparar([{ segundos: 30 }], [{ segundos: 45 }])[0].diferenca).toBe('+15 s')
    const placas = (n: number) => ({ placas: n, reps: 10 })
    expect(comparar([placas(10)], [placas(12)])[0]).toMatchObject({
      atual: '12 placas × 10',
      diferenca: '+2 placas',
      umRm: null,
    })
  })

  it('mostra em linhas separadas quem mudou de kg para placas', () => {
    const linhas = comparar([], [[100, 10], { placas: 12, reps: 10 }])
    expect(linhas.map((l) => l.atual)).toEqual(['100 kg × 10', '12 placas × 10'])
  })

  it('separa as academias, sem comparar uma com a outra', () => {
    const academia = (id: string, nome: string, principal: boolean) => ({
      id,
      nome,
      principal,
      criadaEm: `2026-01-0${principal ? 1 : 2}T12:00:00Z`,
      atualizadaEm: '2026-01-01T12:00:00Z',
    })
    const academias = [academia('a', 'Smart Fit', true), academia(BLUEFIT, 'Bluefit', false)]
    const { evolucao } = relatorio({
      perfil: perfil({ academias }),
      sessoes,
      series: [
        ...series('antes', 'Leg press', [[70, 10]]),
        ...series('agora', 'Leg press', [[130, 10]], { linha: `leg press@${BLUEFIT}` }),
        ...series('agora', 'Leg press', [[70, 10]]),
      ],
    })
    expect(evolucao.map((l) => [l.nome, l.diferenca])).toEqual([
      ['Leg press · Bluefit', 'primeira vez'],
      ['Leg press · Smart Fit', 'igual'],
    ])
  })

  it('segue a ordem da ficha e põe os de fora no fim', () => {
    const { evolucao } = relatorio({
      exercicios: [plano('tB', 0, 'Remada'), plano('tA', 1, 'Supino'), plano('tA', 0, 'Crucifixo')],
      sessoes,
      series: ['Voador', 'Remada', 'Barra', 'Supino', 'Crucifixo'].flatMap((n) =>
        series('agora', n, [[40, 8]]),
      ),
    })
    expect(evolucao.map((l) => l.nome)).toEqual([
      'Crucifixo',
      'Supino',
      'Remada',
      'Barra',
      'Voador',
    ])
  })

  it('marca quem está parado há 4 semanas', () => {
    const datas = ['2026-12-21', '2026-12-28', '2027-01-13', '2027-01-20', '2027-01-27']
    const todas = [...datas, '2027-02-03']
    const { evolucao } = relatorio({
      exercicios: [plano('tA', 0, 'Supino reto')],
      sessoes: todas.map((d) => sessao(d, d)),
      series: todas.flatMap((d) => series(d, 'Supino reto', [[80, 8]])),
    })
    expect(evolucao[0]).toMatchObject({ parado: true, recorde: false })
  })
})

describe('séries por músculo', () => {
  it('usa a média por semana no mês', () => {
    const hoje = '2027-03-01'
    const oito = Array.from({ length: 8 }, () => [40, 10] as [number, number])
    const sessoes = [2, 5, 9, 12, 16, 19].map((d) =>
      sessao(`s${d}`, `2027-02-${String(d).padStart(2, '0')}`),
    )
    const r = relatorio({
      hoje,
      periodo: periodoDe('mes', '2027-02-01', hoje),
      sessoes,
      series: sessoes.flatMap((s) => series(s.id, 'Supino reto', oito)),
    })
    expect(r.musculos).toEqual([{ grupo: 'peito', series: 12, situacao: 'na_meta' }])
  })

  it('mostra zerado o músculo que está na ficha', () => {
    const { musculos } = relatorio({
      exercicios: [plano('tC', 0, 'Agachamento', { grupo: 'quadriceps' })],
    })
    expect(musculos).toEqual([{ grupo: 'quadriceps', series: 0, situacao: 'abaixo' }])
  })
})

describe('faltas e trocas', () => {
  const troca: TrocaDeDia = {
    de: '2027-02-03',
    para: '2027-02-04',
    treinoId: 'tB',
    em: '2027-02-03T10:00:00Z',
  }
  const segESex = [sessao('s1', '2027-02-01'), sessao('s2', '2027-02-05', { treinoId: 'tC' })]

  it('conta o dia da agenda que passou sem treino', () => {
    const { faltas } = relatorio({ hoje: '2027-02-07', sessoes: segESex })
    expect(faltas).toEqual([{ data: '2027-02-03', treino: 'Treino B · Costas e bíceps' }])
  })

  it('a mudança de dia não vira falta', () => {
    const r = relatorio({
      hoje: '2027-02-07',
      perfil: perfil({ trocasDeDia: [troca] }),
      sessoes: [...segESex, sessao('s3', '2027-02-04', { treinoId: 'tB' })],
    })
    expect(r.faltas).toEqual([])
    expect(r.mudancas).toEqual([{ treino: 'Treino B', de: '2027-02-03', para: '2027-02-04' }])
  })

  it('hoje nunca é falta', () => {
    expect(relatorio({ hoje: '2027-02-03', sessoes: segESex.slice(0, 1) }).faltas).toEqual([])
  })

  it('só conta a partir da data da ficha atual', () => {
    const base = entrada()
    const ficha = { ...base.ficha!, criadaEm: '2027-02-04T12:00:00Z' }
    const r = relatorio({ ficha })
    expect(r.faltasDesde).toBe('2027-02-04')
    expect(r.faltas.map((f) => f.data)).toEqual(['2027-02-05'])
  })

  it('lista a troca de exercício uma vez por treino', () => {
    const { trocas } = relatorio({
      exercicios: [plano('tC', 0, 'Agachamento livre')],
      sessoes: [sessao('s1', '2027-02-03')],
      series: series(
        's1',
        'Leg press',
        [
          [100, 10],
          [100, 10],
        ],
        { trocadoDe: 'agachamento livre' },
      ),
    })
    expect(trocas).toEqual([{ data: '2027-02-03', de: 'Agachamento livre', para: 'Leg press' }])
  })
})

describe('peso e anotações', () => {
  const pesagem = (data: string, pesoKg: number): Pesagem => ({
    id: data,
    data,
    pesoKg,
    cinturaCm: null,
    nota: null,
  })

  it('traz o primeiro, o último e a variação', () => {
    const pesagens = [
      pesagem('2027-02-07', 79.4),
      pesagem('2027-01-31', 81),
      pesagem('2027-02-01', 80.2),
    ]
    expect(relatorio({ pesagens }).peso).toEqual({
      primeiro: 80.2,
      ultimo: 79.4,
      variacao: -0.8,
      pesagens: [
        { data: '2027-02-01', kg: 80.2 },
        { data: '2027-02-07', kg: 79.4 },
      ],
    })
    expect(relatorio({}).peso).toBeNull()
  })

  it('mostra só as 8 pesagens mais recentes', () => {
    const hoje = '2027-03-01'
    const pesagens = Array.from({ length: 12 }, (_, i) =>
      pesagem(`2027-02-${String(i + 1).padStart(2, '0')}`, 80 - i / 10),
    )
    const { peso } = relatorio({ hoje, periodo: periodoDe('mes', '2027-02-01', hoje), pesagens })
    expect(peso).toMatchObject({ primeiro: 80, ultimo: 78.9, variacao: -1.1 })
    expect(peso?.pesagens.map((p) => p.data)[0]).toBe('2027-02-05')
    expect(peso?.pesagens).toHaveLength(8)
  })

  it('guarda a nota inteira, como foi escrita', () => {
    const sessoes = [
      sessao('s1', '2027-02-01', { sensacao: 4, notas: ' ombro incomodou no desenvolvimento ' }),
      sessao('s2', '2027-02-03'),
    ]
    expect(relatorio({ sessoes }).anotacoes).toEqual([
      {
        data: '2027-02-01',
        treino: 'Treino A · Peito e tríceps',
        sensacao: 4,
        texto: 'ombro incomodou no desenvolvimento',
      },
    ])
  })
})
