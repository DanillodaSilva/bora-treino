import {
  aderencia,
  aderenciaDe,
  contarNaSemana,
  destaquesCargas,
  diasTreinados,
  estadoDoDia,
  frequenciaSemanal,
  maiorSequencia,
  mapaConstancia,
  resumoDoMes,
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

describe('resumoDoMes', () => {
  const treinos = [{ dias: [1, 3, 5] as DiaSemana[] }]
  const s = (data: string, status: 'concluida' | 'em_andamento' = 'concluida') => ({ data, status })

  it('conta um treino por dia e a aderência até hoje', () => {
    const sessoes = [
      s('2026-12-01'),
      s('2026-12-02'),
      s('2026-12-02'),
      s('2026-12-04'),
      s('2026-12-07', 'em_andamento'),
      s('2026-11-30'),
    ]
    expect(resumoDoMes(sessoes, treinos, '2026-12-01', '2026-12-07')).toEqual({
      treinos: 3,
      aderencia: 100,
    })
  })

  it('mês sem dia planejado até hoje não tem aderência', () => {
    expect(resumoDoMes([], treinos, '2027-01-01', '2026-12-07')).toEqual({
      treinos: 0,
      aderencia: null,
    })
  })

  it('aderência parcial', () => {
    expect(resumoDoMes([s('2026-12-02')], treinos, '2026-12-01', '2026-12-07').aderencia).toBe(33)
  })
})

describe('dias antes do início', () => {
  const planejados = new Set([1, 3, 5])
  it('dia planejado antes do perfil existir fica neutro', () => {
    expect(estadoDoDia('2026-11-30', '2026-12-07', new Set(), planejados, '2026-12-02')).toBe(
      'descanso',
    )
    expect(estadoDoDia('2026-12-02', '2026-12-07', new Set(), planejados, '2026-12-02')).toBe(
      'perdido',
    )
  })

  it('a aderência do mês ignora os dias antes do início', () => {
    const sessoes = [{ data: '2026-12-04', status: 'concluida' as const }]
    expect(
      resumoDoMes(sessoes, [{ dias: [1, 3, 5] }], '2026-12-01', '2026-12-07', '2026-12-04'),
    ).toEqual({ treinos: 1, aderencia: 50 })
  })
})

describe('destaquesCargas', () => {
  it('treinos por dia, volume de 4 semanas e recordes do mês', () => {
    const sessoes = [
      { data: '2026-11-01', status: 'concluida' as const },
      { data: '2026-11-20', status: 'concluida' as const },
      { data: '2026-11-20', status: 'concluida' as const },
      { data: '2026-12-03', status: 'concluida' as const },
    ]
    const datas = new Map([
      ['a', '2026-11-01'],
      ['b', '2026-11-20'],
      ['c', '2026-12-03'],
    ])
    const series = [
      { sessaoId: 'a', cargaKg: 100, reps: 10, feita: true },
      { sessaoId: 'b', cargaKg: 40, reps: 10, feita: true },
      { sessaoId: 'b', cargaKg: 40, reps: 10, feita: false },
      { sessaoId: 'c', cargaKg: 62.5, reps: 8, feita: true },
      { sessaoId: 'c', cargaKg: null, reps: 15, feita: true },
    ]
    expect(
      destaquesCargas(sessoes, series, datas, ['2026-11-20', '2026-12-03'], '2026-12-07'),
    ).toEqual({ treinos: 3, volume4s: 900, recordesMes: 1 })
  })
})
