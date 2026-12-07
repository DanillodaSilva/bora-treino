import {
  aderencia,
  aderenciaDe,
  contarNaSemana,
  diasTreinados,
  estadoDoDia,
  frequenciaSemanal,
  maiorSequencia,
  mapaConstancia,
  semanaAtual,
  semanasAnteriores,
  sequencia,
  seriesPorGrupo,
} from '@/dominio/estatisticas'
import type { DiaSemana } from '@/tipos'

const concluida = (data: string) => ({ data, status: 'concluida' as const })
const treinos = [{ dias: [1, 3, 5] as DiaSemana[] }]

describe('aderenciaDe', () => {
  it('9 de 12 dá 75', () => {
    expect(aderenciaDe(9, 12)).toBe(75)
  })
  it('sem planejados é null', () => {
    expect(aderenciaDe(5, 0)).toBeNull()
  })
  it('limita a 100', () => {
    expect(aderenciaDe(15, 12)).toBe(100)
  })
})

describe('diasTreinados', () => {
  it('ignora sessões em andamento e dias repetidos', () => {
    const set = diasTreinados([
      concluida('2026-11-02'),
      concluida('2026-11-02'),
      { data: '2026-11-03', status: 'em_andamento' },
    ])
    expect([...set]).toEqual(['2026-11-02'])
  })
})

describe('semanasAnteriores', () => {
  it('lista as semanas anteriores em ordem crescente', () => {
    expect(semanasAnteriores('2026-11-10', 2)).toEqual(['2026-10-26', '2026-11-02'])
  })
})

describe('sequencia', () => {
  const semana = (inicio: string) => [
    concluida(inicio),
    concluida(inicio.replace(/\d\d$/, (d) => String(Number(d) + 2).padStart(2, '0'))),
    concluida(inicio.replace(/\d\d$/, (d) => String(Number(d) + 4).padStart(2, '0'))),
  ]
  const anteriores = [...semana('2026-10-12'), ...semana('2026-10-19'), ...semana('2026-10-26')]

  it('não quebra pela semana atual incompleta', () => {
    const sessoes = [...anteriores, concluida('2026-11-02')]
    expect(sequencia(sessoes, 3, '2026-11-03')).toBe(3)
  })
  it('conta a semana atual quando já bateu a meta', () => {
    const sessoes = [...anteriores, ...semana('2026-11-02')]
    expect(sequencia(sessoes, 3, '2026-11-06')).toBe(4)
  })
  it('quebra quando a semana anterior ficou incompleta', () => {
    const sessoes = [...semana('2026-10-19'), concluida('2026-10-26')]
    expect(sequencia(sessoes, 3, '2026-11-03')).toBe(0)
  })
  it('sem sessões é zero', () => {
    expect(sequencia([], 3, '2026-11-03')).toBe(0)
  })
  it('maiorSequencia acha o maior trecho', () => {
    expect(maiorSequencia(anteriores, 3, '2026-11-03')).toBe(3)
    expect(maiorSequencia([], 3, '2026-11-03')).toBe(0)
  })
})

describe('semanaAtual e contarNaSemana', () => {
  const sessoes = [concluida('2026-11-02'), concluida('2026-11-04'), concluida('2026-10-30')]
  it('conta os dias treinados na semana de hoje', () => {
    expect(semanaAtual(sessoes, '2026-11-05')).toBe(2)
  })
  it('contarNaSemana usa o início informado', () => {
    expect(contarNaSemana(diasTreinados(sessoes), '2026-10-26')).toBe(1)
  })
})

describe('frequenciaSemanal', () => {
  it('retorna a quantidade de semanas pedida terminando na atual', () => {
    const lista = frequenciaSemanal([concluida('2026-11-03')], '2026-11-05', 4)
    expect(lista).toHaveLength(4)
    expect(lista[3]).toEqual({ inicio: '2026-11-02', dias: 1 })
    expect(lista[0].inicio).toBe('2026-10-12')
  })
})

describe('mapaConstancia', () => {
  it('tem 112 dias por padrão', () => {
    expect(mapaConstancia([], treinos, '2026-11-05')).toHaveLength(112)
  })
  it('termina no domingo da semana atual', () => {
    const mapa = mapaConstancia([], treinos, '2026-11-05')
    expect(mapa[111].data).toBe('2026-11-08')
  })
  it('classifica os estados dos dias', () => {
    const mapa = mapaConstancia([concluida('2026-11-02')], treinos, '2026-11-05')
    const estado = (d: string) => mapa.find((x) => x.data === d)?.estado
    expect(estado('2026-11-02')).toBe('treinou')
    expect(estado('2026-11-03')).toBe('descanso')
    expect(estado('2026-10-30')).toBe('perdido')
    expect(estado('2026-11-05')).toBe('descanso')
    expect(estado('2026-11-06')).toBe('futuro')
  })
})

describe('estadoDoDia', () => {
  const planejados = new Set<number>([1, 3, 5])
  it('hoje planejado e não treinado é futuro', () => {
    expect(estadoDoDia('2026-11-04', '2026-11-04', new Set(), planejados)).toBe('futuro')
  })
  it('dia passado planejado sem treino é perdido', () => {
    expect(estadoDoDia('2026-11-02', '2026-11-04', new Set(), planejados)).toBe('perdido')
  })
  it('dia futuro sem treino planejado é descanso', () => {
    expect(estadoDoDia('2026-11-08', '2026-11-04', new Set(), planejados)).toBe('descanso')
  })
})

describe('aderencia', () => {
  it('considera as 4 semanas anteriores', () => {
    const sessoes = [concluida('2026-10-12'), concluida('2026-10-14'), concluida('2026-10-16')]
    expect(aderencia(sessoes, treinos, '2026-11-10')).toBe(25)
  })
})

describe('seriesPorGrupo', () => {
  it('separa semana atual e média das anteriores', () => {
    const series = [
      { grupo: 'peito' as const, data: '2026-11-03' },
      { grupo: 'peito' as const, data: '2026-11-04' },
      { grupo: 'peito' as const, data: '2026-10-27' },
      { grupo: 'peito' as const, data: '2026-10-20' },
      { grupo: 'costas' as const, data: '2026-10-27' },
      { grupo: 'costas' as const, data: '2026-01-01' },
    ]
    const resultado = seriesPorGrupo(series, '2026-11-05')
    expect(resultado[0]).toEqual({ grupo: 'peito', atual: 2, media: 0.5 })
    expect(resultado[1]).toEqual({ grupo: 'costas', atual: 0, media: 0.3 })
  })
})
