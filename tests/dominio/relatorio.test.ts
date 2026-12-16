import { describe, expect, it } from 'vitest'
import { resumoMes } from '@/dominio/resumoMes'
import {
  montarRelatorio,
  moverPeriodo,
  periodoDe,
  periodoInicial,
  textoDasSeries,
  textoDoPeriodo,
} from '@/dominio/relatorio'
import { KG } from '@/dominio/unidades'
import { entrada, perfil, plano, series, sessao } from './montarRelatorio'

const PLACA = { unidade: 'placa' as const, kgPorPlaca: null }
const CORPO = { unidade: 'corpo' as const, kgPorPlaca: null }

describe('período do relatório', () => {
  it('a semana vai de segunda a domingo e o mês vai do dia 1 ao último', () => {
    const semana = periodoDe('semana', '2027-02-03', '2027-02-08')
    expect(semana).toEqual({
      tipo: 'semana',
      inicio: '2027-02-01',
      fim: '2027-02-07',
      emAndamento: false,
    })
    expect(moverPeriodo(semana, -1, '2027-02-08')).toMatchObject({
      inicio: '2027-01-25',
      fim: '2027-01-31',
    })
    const mes = periodoDe('mes', '2027-02-16', '2027-02-16')
    expect(mes).toMatchObject({ inicio: '2027-02-01', fim: '2027-02-28', emAndamento: true })
    expect(moverPeriodo(mes, -1, '2027-02-16')).toMatchObject({
      inicio: '2027-01-01',
      fim: '2027-01-31',
    })
  })

  it('abre no período passado e, sem treino nele, no atual', () => {
    const hoje = '2027-02-10'
    expect(periodoInicial('semana', [sessao('s', '2027-02-03')], hoje).inicio).toBe('2027-02-01')
    expect(periodoInicial('semana', [sessao('s', '2027-01-20')], hoje).inicio).toBe('2027-02-08')
    const aberta = sessao('s', '2027-02-03', { status: 'em_andamento' })
    expect(periodoInicial('semana', [aberta], hoje).inicio).toBe('2027-02-08')
  })

  it('escreve a semana que cruza o mês e o ano com as datas inteiras', () => {
    const texto = (inicio: string, fim: string) => textoDoPeriodo({ inicio, fim })
    expect(texto('2027-02-01', '2027-02-07')).toBe('1 a 7 de fevereiro de 2027')
    expect(texto('2027-02-22', '2027-02-28')).toBe('22 a 28 de fevereiro de 2027')
    expect(texto('2027-03-29', '2027-04-04')).toBe('29 de março a 4 de abril de 2027')
    expect(texto('2026-12-28', '2027-01-03')).toBe('28 de dezembro de 2026 a 3 de janeiro de 2027')
  })
})

describe('séries em texto', () => {
  it('junta as iguais que vêm seguidas', () => {
    const feitas = series('s', 'Supino', [
      [35, 6],
      [35, 6],
      [32.5, 8],
    ])
    expect(textoDasSeries(feitas, KG)).toBe('2 × (35 kg × 6) · 32,5 kg × 8')
  })

  it('mostra cada formato do jeito dele', () => {
    const texto = (s: Parameters<typeof series>[2], config: typeof KG) =>
      textoDasSeries(series('s', 'X', s), config)
    expect(texto([{ cargaKg: 90, corpoKg: 80, ajusteKg: 10, reps: 8 }], CORPO)).toBe(
      'Corpo +10 kg × 8',
    )
    expect(texto([{ segundos: 45 }], KG)).toBe('45 s')
    expect(texto([{ placas: 12, reps: 10 }], PLACA)).toBe('12 placas × 10')
    expect(texto([[null, 15]], KG)).toBe('15 reps')
    expect(texto([{ cargaKg: 40, reps: 8, quedas: [{ cargaKg: 30, reps: 6 }] }], KG)).toBe(
      '40 kg × 8 + queda 30 kg × 6',
    )
  })

  it('mantém a unidade em que a série foi anotada', () => {
    const misto = series('s', 'Leg press', [[100, 10], { placas: 12, reps: 10 }])
    expect(textoDasSeries(misto, PLACA)).toBe('100 kg × 10 · 12 placas × 10')
    expect(textoDasSeries(misto, KG)).toBe('100 kg × 10 · 12 placas × 10')
  })
})

describe('treinos feitos', () => {
  const exercicios = [plano('tA', 0, 'Supino reto', { series: 4 }), plano('tA', 1, 'Crucifixo')]
  const daSessao = (quantas: number, linhas = quantas) =>
    series(
      's1',
      'Supino reto',
      Array.from({ length: linhas }, (_, i) => ({ cargaKg: 40, reps: 8, feita: i < quantas })),
      { exercicioId: 'tA-0' },
    )
  const treinos = (parcial: Parameters<typeof entrada>[0]) =>
    montarRelatorio(entrada({ exercicios, sessoes: [sessao('s1', '2027-02-01')], ...parcial }))
      .treinos

  it('traz o título com a letra e a duração, e a academia só se houver duas', () => {
    const [um] = treinos({})
    expect(um).toMatchObject({
      titulo: 'Treino A · Peito e tríceps',
      minutos: 58,
      academia: null,
    })
    const academia = (id: string, nome: string, principal: boolean) => ({
      id,
      nome,
      principal,
      criadaEm: `2026-01-0${id}T12:00:00Z`,
      atualizadaEm: '2026-01-01T12:00:00Z',
    })
    const academias = [academia('1', 'Smart Fit', true), academia('2', 'Bluefit', false)]
    const [dois] = treinos({ perfil: perfil({ academias }) })
    expect(dois.academia).toBe('Smart Fit')
  })

  it('marca o que faltou, o que sobrou e a semana leve', () => {
    const marcas = (lista: ReturnType<typeof series>) =>
      treinos({ series: lista })[0].exercicios[0].marcas
    expect(marcas(daSessao(2, 4))).toEqual(['(2 de 4 séries)'])
    expect(marcas(daSessao(4))).toEqual([])
    expect(marcas(daSessao(5))).toEqual(['(+1)'])
    expect(marcas(daSessao(3).map((s) => ({ ...s, leve: true })))).toEqual(['leve'])
  })

  it('não compara com a ficha quando ela mudou depois do treino', () => {
    const mudou = [{ ...exercicios[0], atualizadoEm: '2027-02-05T12:00:00Z' }]
    expect(treinos({ exercicios: mudou, series: daSessao(3) })[0].exercicios[0].marcas).toEqual([])
  })

  it('deixa de fora o treino em andamento e aceita check-in', () => {
    const lista = treinos({
      sessoes: [
        sessao('s1', '2027-02-03', { tipo: 'checkin', inicio: null, fim: null }),
        sessao('s2', '2027-02-04', { status: 'em_andamento' }),
        sessao('s3', '2027-01-31'),
      ],
    })
    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({ semSeries: true, minutos: 0, exercicios: [] })
  })
})

describe('totais', () => {
  it('conta o dia uma vez e mostra os planejados até hoje', () => {
    const sessoes = [
      sessao('s1', '2027-02-01'),
      sessao('s2', '2027-02-01', { inicio: '2027-02-01T18:00:00', fim: '2027-02-01T18:30:00' }),
      sessao('s3', '2027-02-04', { cardioMin: 20 }),
    ]
    const { totais, treinos } = montarRelatorio(entrada({ sessoes }))
    expect(treinos.map((t) => t.id)).toEqual(['s1', 's2', 's3'])
    expect(totais).toMatchObject({ feitos: 2, planejados: 3, minutos: 146, cardioMin: 20 })
    const noMeio = entrada({ sessoes: [sessoes[0]], hoje: '2027-02-02' })
    expect(montarRelatorio(noMeio).totais).toMatchObject({ feitos: 1, planejados: 1 })
  })

  it('aceita mais treinos que o planejado', () => {
    const sessoes = [1, 2, 3, 4, 5].map((d) => sessao(`s${d}`, `2027-02-0${d}`))
    expect(montarRelatorio(entrada({ sessoes })).totais).toMatchObject({ feitos: 5, planejados: 3 })
  })

  it('não inventa planejados antes de a ficha existir', () => {
    const base = entrada()
    const ficha = { ...base.ficha!, criadaEm: '2027-02-03T12:00:00Z' }
    expect(montarRelatorio({ ...base, ficha }).totais.planejados).toBeNull()
    expect(montarRelatorio({ ...base, ficha: null }).totais.planejados).toBeNull()
  })

  it('bate com o resumo do mês', () => {
    const sessoes = [
      sessao('a', '2027-01-20'),
      sessao('b', '2027-02-03'),
      sessao('c', '2027-02-10', { cardioMin: 15 }),
    ]
    const lista = [
      ...series('a', 'Supino reto', [[60, 8]]),
      ...series('b', 'Supino reto', [[62.5, 8]]),
      ...series('c', 'Supino reto', [
        [65, 8],
        [65, 6],
      ]),
    ]
    const hoje = '2027-03-02'
    const { totais } = montarRelatorio(
      entrada({ hoje, periodo: periodoDe('mes', '2027-02-01', hoje), sessoes, series: lista }),
    )
    const tela = resumoMes({ mes: '2027-02', sessoes, series: lista, diasPorSemana: 4 })
    expect(totais.volumeKg).toBe(tela.volumeKg)
    expect(totais.recordes).toBe(tela.totalRecordes)
    expect(totais.recordes).toBe(1)
    expect(totais.cardioMin).toBe(tela.cardioMin)
    expect(totais.feitos).toBe(tela.diasTreinados.length)
  })
})
