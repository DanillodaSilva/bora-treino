import { describe, expect, it } from 'vitest'
import {
  corDoMapa,
  detalheDoMusculo,
  limitarMeta,
  linhasDaSemana,
  mediaPorSemana,
  metaDeSeries,
  seriesDoPeriodo,
  seriesOutros,
  seriesPorGrupo,
  situacaoNaMeta,
  textoUltimaVez,
  type SerieMusculo,
} from '@/dominio/musculos'
import type { Grupo } from '@/tipos'

const META = { min: 10, max: 16 }
const sessao = (id: string, data: string, status: 'concluida' | 'em_andamento' = 'concluida') => ({
  id,
  data,
  status,
})

function series(
  sessaoId: string,
  nome: string,
  grupo: Grupo,
  quantidade: number,
  parcial: Partial<SerieMusculo> = {},
): SerieMusculo[] {
  return Array.from({ length: quantidade }, () => ({
    sessaoId,
    chave: nome.toLowerCase(),
    nomeExercicio: nome,
    grupo,
    cargaKg: 40,
    reps: 10,
    feita: true,
    ...parcial,
  }))
}

describe('seriesPorGrupo', () => {
  it('conta só séries feitas e deixa cardio e outro de fora', () => {
    const total = seriesPorGrupo(
      [
        ...series('s1', 'Supino', 'peito', 4),
        ...series('s1', 'Crucifixo', 'peito', 3),
        ...series('s1', 'Supino', 'peito', 1, { feita: false }),
        ...series('s1', 'Esteira', 'cardio', 2),
        ...series('s1', 'Rolo', 'outro', 2),
      ],
      [sessao('s1', '2026-12-08')],
      '2026-12-07',
      '2026-12-13',
    )
    expect(total.peito).toBe(7)
    expect(total.cardio).toBe(0)
    expect(total.outro).toBe(0)
  })

  it('ignora sessão em andamento, fora do intervalo e série sem reps nem carga', () => {
    const sessoes = [
      sessao('aberta', '2026-12-08', 'em_andamento'),
      sessao('antiga', '2026-12-06'),
      sessao('ok', '2026-12-13'),
    ]
    const lista = [
      ...series('aberta', 'Remada', 'costas', 3),
      ...series('antiga', 'Remada', 'costas', 3),
      ...series('ok', 'Remada', 'costas', 1, { cargaKg: null, reps: null }),
      ...series('ok', 'Remada', 'costas', 1, { cargaKg: null, reps: 12 }),
      ...series('ok', 'Remada', 'costas', 1, { cargaKg: null, reps: null, placas: 5 }),
    ]
    expect(seriesPorGrupo(lista, sessoes, '2026-12-07', '2026-12-13').costas).toBe(2)
  })

  it('conta o grupo outro numa linha própria', () => {
    const lista = series('s1', 'Rolo', 'outro', 3)
    expect(seriesOutros(lista, [sessao('s1', '2026-12-08')], '2026-12-07', '2026-12-13')).toBe(3)
  })
})

describe('períodos', () => {
  const sessoes = [
    sessao('seg', '2026-12-07'),
    sessao('dom', '2026-12-06'),
    sessao('a', '2026-11-10'),
  ]
  const lista = [
    ...series('seg', 'Remada', 'costas', 10),
    ...series('dom', 'Remada', 'costas', 12),
    ...series('a', 'Remada', 'costas', 8),
  ]

  it('separa esta semana, 7 dias e a média de 30 dias', () => {
    expect(seriesDoPeriodo(lista, sessoes, 'semana', '2026-12-09').costas).toBe(10)
    expect(seriesDoPeriodo(lista, sessoes, '7d', '2026-12-09').costas).toBe(22)
    expect(seriesDoPeriodo(lista, sessoes, '30d', '2026-12-09').costas).toBe(7)
  })

  it('o dia 30 antes de hoje já fica fora', () => {
    expect(seriesDoPeriodo(lista, sessoes, '30d', '2026-12-10').costas).toBe(5.1)
  })

  it('30 séries em 30 dias dão 7,0 por semana', () => {
    expect(mediaPorSemana(30)).toBe(7)
  })
})

describe('meta', () => {
  it('usa o padrão pela experiência e respeita a escolhida', () => {
    expect(metaDeSeries({ experiencia: 'iniciante' })).toEqual({ min: 8, max: 12 })
    expect(metaDeSeries({ experiencia: 'intermediario', metaSeries: null })).toEqual(META)
    expect(metaDeSeries({ experiencia: 'avancado' })).toEqual({ min: 12, max: 20 })
    expect(metaDeSeries({ experiencia: 'avancado', metaSeries: { min: 5, max: 6 } })).toEqual({
      min: 5,
      max: 6,
    })
  })

  it.each([
    [9, 'abaixo'],
    [10, 'na_meta'],
    [16, 'na_meta'],
    [17, 'acima'],
  ])('%i séries: %s', (n, esperado) => expect(situacaoNaMeta(n, META)).toBe(esperado))

  it.each([
    [0, 'nada'],
    [5, 'pouco'],
    [12, 'na_meta'],
    [20, 'acima'],
  ])('cor do mapa com %i séries: %s', (n, esperado) => expect(corDoMapa(n, META)).toBe(esperado))

  it('limita os steppers', () => {
    expect(limitarMeta({ min: 0, max: 99 })).toEqual({ min: 1, max: 40 })
    expect(limitarMeta({ min: 20, max: 12 })).toEqual({ min: 20, max: 20 })
  })
})

describe('linhas e detalhe', () => {
  it('ordena pela quantidade e põe no fim os zerados da ficha', () => {
    const total = seriesPorGrupo([], [], '2026-12-07', '2026-12-13')
    const linhas = linhasDaSemana({ ...total, biceps: 3, costas: 9 }, ['peito', 'costas', 'cardio'])
    expect(linhas).toEqual([
      { grupo: 'costas', series: 9 },
      { grupo: 'biceps', series: 3 },
      { grupo: 'peito', series: 0 },
    ])
  })

  it('traz os 3 exercícios com mais séries e a última vez de todo o histórico', () => {
    const sessoes = [sessao('s1', '2026-12-07'), sessao('s0', '2026-11-01')]
    const lista = [
      ...series('s1', 'Supino', 'peito', 4),
      ...series('s1', 'Crucifixo', 'peito', 2),
      ...series('s1', 'Peck', 'peito', 3),
      ...series('s1', 'Flexão', 'peito', 1),
      ...series('s0', 'Stiff', 'posterior', 3),
    ]
    const peito = detalheDoMusculo(lista, sessoes, 'peito', '2026-12-07', '2026-12-13')
    expect(peito.exercicios.map((e) => [e.nome, e.series])).toEqual([
      ['Supino', 4],
      ['Peck', 3],
      ['Crucifixo', 2],
    ])
    const posterior = detalheDoMusculo(lista, sessoes, 'posterior', '2026-12-07', '2026-12-13')
    expect(posterior).toEqual({ ultimaVez: '2026-11-01', exercicios: [] })
  })

  it('escreve a última vez', () => {
    expect(textoUltimaVez('2026-12-09', '2026-12-09')).toBe('Última vez: hoje')
    expect(textoUltimaVez('2026-12-08', '2026-12-09')).toBe('Última vez: ontem')
    expect(textoUltimaVez('2026-12-07', '2026-12-09')).toBe('Última vez: há 2 dias')
    expect(textoUltimaVez(null, '2026-12-09')).toContain('ainda não')
  })
})
