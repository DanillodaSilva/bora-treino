import { describe, expect, it } from 'vitest'
import {
  compararVolume,
  elefantesDe,
  mesesComResumo,
  resumoMes,
  resumoParaAvisar,
  textoElefantes,
  type EntradaResumo,
} from '@/dominio/resumoMes'
import { cargaDaSerie } from '@/dominio/unidades'

type Sessao = EntradaResumo['sessoes'][number]
type Serie = EntradaResumo['series'][number]

const sessao = (id: string, data: string, extra: Partial<Sessao> = {}): Sessao => ({
  id,
  data,
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T07:00:00`,
  fim: `${data}T08:00:00`,
  ...extra,
})

const series = (
  sessaoId: string,
  nome: string,
  quantidade: number,
  cargaKg: number | null,
  reps: number,
  extra: Partial<Serie> = {},
): Serie[] =>
  Array.from({ length: quantidade }, () => ({
    sessaoId,
    chave: nome.toLowerCase(),
    nomeExercicio: nome,
    grupo: 'peito',
    cargaKg,
    reps,
    feita: true,
    ...extra,
  }))

const resumo = (parcial: Partial<EntradaResumo>) =>
  resumoMes({ mes: '2026-11', sessoes: [], series: [], diasPorSemana: 3, ...parcial })

describe('volume do mês', () => {
  const sessoes = [sessao('s1', '2026-11-10')]
  const supino = series('s1', 'Supino', 20, 60, 10)

  it('soma kg e placas com peso', () => {
    const { cargaKg } = cargaDaSerie(5, { unidade: 'placa', kgPorPlaca: 10 })
    const r = resumo({ sessoes, series: [...supino, ...series('s1', 'Puxada', 10, cargaKg, 12)] })
    expect(r.volumeKg).toBe(18_000)
    expect(r.toneladas).toBe(18)
  })

  it('placas sem peso ficam de fora', () => {
    const { cargaKg } = cargaDaSerie(5, { unidade: 'placa', kgPorPlaca: null })
    const r = resumo({ sessoes, series: [...supino, ...series('s1', 'Puxada', 10, cargaKg, 12)] })
    expect(r.volumeKg).toBe(12_000)
  })

  it.each([
    [18.4, 3],
    [4, 0.5],
    [1, 0],
  ])('%f t dão %f elefante(s)', (t, n) => expect(elefantesDe(t)).toBe(n))

  it('escreve os elefantes', () => {
    expect([0, 0.5, 1, 1.5, 3, 2.5].map(textoElefantes)).toEqual([
      null,
      'meio elefante',
      '1 elefante',
      '1 elefante e meio',
      '3 elefantes',
      '2 elefantes e meio',
    ])
  })

  it('compara com o mês anterior só quando ele teve volume', () => {
    expect(compararVolume(18_400, 16_400)).toBe(12)
    expect(compararVolume(18_400, 0)).toBeNull()
    const antes = [sessao('s0', '2026-10-31'), ...sessoes]
    const r = resumo({ sessoes: antes, series: [...series('s0', 'Supino', 10, 60, 10), ...supino] })
    expect(r.comparacao).toBe(100)
    expect(resumo({ sessoes, series: supino }).comparacao).toBeNull()
  })
})

describe('recordes do mês', () => {
  const sessoes = [sessao('antes', '2026-10-10'), sessao('mes', '2026-11-10')]

  it('ordena pela alta percentual', () => {
    const r = resumo({
      sessoes,
      series: [
        ...series('antes', 'Agachamento', 1, 100, 1),
        ...series('antes', 'Supino', 1, 70, 1),
        ...series('mes', 'Agachamento', 1, 101, 1),
        ...series('mes', 'Supino', 1, 76, 1),
      ],
    })
    expect(r.recordes.map((x) => [x.nome, x.altaPct, x.altaKg])).toEqual([
      ['Supino', 8.6, 6],
      ['Agachamento', 1, 1],
    ])
    expect(r.recordes[0]).toMatchObject({ cargaKg: 76, reps: 1 })
  })

  it('mostra no máximo 3, mas conta todos', () => {
    const nomes = ['A', 'B', 'C', 'D']
    const r = resumo({
      sessoes,
      series: nomes.flatMap((n) => [
        ...series('antes', n, 1, 50, 5),
        ...series('mes', n, 1, 60, 5),
      ]),
    })
    expect(r.recordes).toHaveLength(3)
    expect(r.totalRecordes).toBe(4)
  })

  it('completa os 3 com peso do corpo e tempo, sem contar como alta em %', () => {
    const corpo = { corpoKg: 80, ajusteKg: 0 }
    const r = resumo({
      sessoes,
      series: [
        ...series('antes', 'Supino', 1, 70, 1),
        ...series('mes', 'Supino', 1, 76, 1),
        ...series('antes', 'Barra fixa', 1, 80, 8, corpo),
        ...series('mes', 'Barra fixa', 1, 80, 9, corpo),
        ...series('antes', 'Prancha', 1, null, 0, { segundos: 60 }),
        ...series('mes', 'Prancha', 1, null, 0, { segundos: 75 }),
      ],
    })
    expect(r.recordes.map((x) => [x.nome, x.texto, x.alta])).toEqual([
      ['Supino', '76 kg × 1', '+6 kg'],
      ['Barra fixa', 'Corpo × 9', '+1 rep'],
      ['Prancha', '1:15', '+15 s'],
    ])
  })

  it('mais lastro vira alta em kg e peso do corpo maior não é recorde', () => {
    const r = resumo({
      sessoes,
      series: [
        ...series('antes', 'Barra fixa', 1, 80, 8, { corpoKg: 80, ajusteKg: 0 }),
        ...series('mes', 'Barra fixa', 1, 85, 3, { corpoKg: 80, ajusteKg: 5 }),
        ...series('antes', 'Flexão', 1, 52, 10, { corpoKg: 52, ajusteKg: 0 }),
        ...series('mes', 'Flexão', 1, 55, 10, { corpoKg: 55, ajusteKg: 0 }),
      ],
    })
    expect(r.recordes.map((x) => [x.nome, x.texto, x.alta])).toEqual([
      ['Barra fixa', 'Corpo +5 kg × 3', '+5 kg'],
    ])
  })

  it('no primeiro mês não há recorde', () => {
    const r = resumo({ sessoes: [sessoes[1]], series: series('mes', 'Supino', 3, 60, 8) })
    expect(r.recordes).toEqual([])
  })
})

describe('Capi, músculo, semanas e cardio', () => {
  it('XP de 150 para 470 leva do estágio 2 ao 5', () => {
    const r = resumo({
      missoes: [
        { data: '2026-10-20', xp: 150 },
        { data: '2026-11-01', xp: 100 },
        { data: '2026-11-30', xp: 220 },
        { data: '2026-12-01', xp: 500 },
      ],
    })
    expect(r.capi.antes).toMatchObject({ xp: 150, estagio: 2, nomeEstagio: 'Animada' })
    expect(r.capi.depois).toMatchObject({ xp: 470, estagio: 5, nomeEstagio: 'Forte' })
    expect(r.capi.xp).toBe(320)
  })

  it('traz só as medalhas conquistadas no mês', () => {
    const medalha = (id: string, conquistadaEm: string | null) => ({
      id,
      conquistada: conquistadaEm !== null,
      conquistadaEm,
      atual: 1,
      alvo: 1,
    })
    const r = resumo({
      medalhas: [medalha('a', '2026-10-31'), medalha('b', '2026-11-30'), medalha('c', null)],
    })
    expect(r.capi.medalhas).toEqual(['b'])
  })

  it('acha o músculo do mês, os dias, as semanas e o cardio', () => {
    const datas = ['2026-11-09', '2026-11-11', '2026-11-13', '2026-11-13']
    const sessoes = datas.map((d, i) => sessao(`s${i}`, d, { cardioMin: 10 }))
    const r = resumo({
      sessoes,
      series: [
        ...series('s0', 'Supino', 4, 60, 10),
        ...series('s1', 'Remada', 6, 60, 10, { grupo: 'costas' }),
        ...series('s2', 'Esteira', 9, null, 10, { grupo: 'cardio' }),
      ],
    })
    expect(r.treinos).toBe(4)
    expect(r.diasTreinados).toEqual(['2026-11-09', '2026-11-11', '2026-11-13'])
    expect(r.musculoTop).toEqual({ grupo: 'costas', series: 6 })
    expect(r.mapa.costas).toBe(1.4)
    expect(r.cardioMin).toBe(40)
  })

  it('conta as semanas seguidas até o fim do mês', () => {
    const datas = [
      '2026-11-16',
      '2026-11-18',
      '2026-11-20',
      '2026-11-23',
      '2026-11-25',
      '2026-11-27',
    ]
    const depois = ['2026-12-01', '2026-12-02', '2026-12-04']
    const sessoes = [...datas, ...depois].map((d, i) => sessao(`s${i}`, d))
    expect(resumo({ sessoes }).semanas).toBe(2)
  })

  it('mês só de check-ins tem treinos e volume zero', () => {
    const r = resumo({ sessoes: [sessao('c', '2026-11-04', { tipo: 'checkin' })] })
    expect(r).toMatchObject({ treinos: 1, volumeKg: 0, elefantes: 0, musculoTop: null })
    expect(r.recordes).toEqual([])
  })
})

describe('mesesComResumo', () => {
  it('lista do mais novo ao mais antigo, sem o mês atual', () => {
    const sessoes = [
      sessao('a', '2026-09-30'),
      sessao('b', '2026-11-02'),
      sessao('c', '2026-11-20'),
      sessao('d', '2026-12-01'),
      sessao('e', '2026-10-01', { status: 'em_andamento' }),
    ]
    expect(mesesComResumo(sessoes, '2026-12-09')).toEqual(['2026-11', '2026-09'])
  })
})

describe('resumoParaAvisar', () => {
  const sessoes = [sessao('a', '2026-11-20')]

  it.each([
    ['2026-12-01', '2026-11'],
    ['2026-12-07', '2026-11'],
    ['2026-12-08', null],
    ['2026-11-30', null],
    ['2027-01-02', null],
  ])('em %s: %s', (hoje, mes) => expect(resumoParaAvisar(sessoes, [], hoje)).toBe(mes))

  it('não volta depois de visto', () => {
    expect(resumoParaAvisar(sessoes, ['2026-11'], '2026-12-01')).toBeNull()
  })
})
