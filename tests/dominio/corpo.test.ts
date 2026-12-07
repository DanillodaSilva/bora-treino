import {
  faixaImc,
  faltaMeta,
  imc,
  mediaMovel,
  pesoAtual,
  umaCasa,
  variacao30,
  variacaoTotal,
} from '@/dominio/corpo'

const pesagens = [
  { data: '2026-12-09', pesoKg: 81.0 },
  { data: '2026-12-01', pesoKg: 82.0 },
  { data: '2026-12-06', pesoKg: 81.2 },
  { data: '2026-12-03', pesoKg: 81.6 },
]

describe('imc', () => {
  it('82,4 kg a 178 cm dá 26,0', () => {
    expect(imc(82.4, 178)).toBe(26.0)
  })
})

describe('faixaImc', () => {
  it('classifica pelos limites', () => {
    expect(faixaImc(18.4)).toBe('Abaixo de 18,5')
    expect(faixaImc(18.5)).toBe('Entre 18,5 e 24,9')
    expect(faixaImc(24.9)).toBe('Entre 18,5 e 24,9')
    expect(faixaImc(25)).toBe('Entre 25 e 29,9')
    expect(faixaImc(29.9)).toBe('Entre 25 e 29,9')
    expect(faixaImc(30)).toBe('30 ou mais')
  })
})

describe('umaCasa', () => {
  it('arredonda para uma casa', () => {
    expect(umaCasa(81.26)).toBe(81.3)
  })
})

describe('mediaMovel', () => {
  const resultado = mediaMovel(pesagens)
  it('ordena por data', () => {
    expect(resultado.map((p) => p.data)).toEqual([
      '2026-12-01',
      '2026-12-03',
      '2026-12-06',
      '2026-12-09',
    ])
  })
  it('em 06/12 a média é 81,6', () => {
    expect(resultado.find((p) => p.data === '2026-12-06')?.media).toBe(81.6)
  })
  it('em 09/12 a média é 81,3', () => {
    expect(resultado.find((p) => p.data === '2026-12-09')?.media).toBe(81.3)
  })
  it('na primeira pesagem a média é o próprio peso', () => {
    expect(resultado[0].media).toBe(82)
  })
})

describe('pesoAtual', () => {
  it('é o da data mais recente', () => {
    expect(pesoAtual(pesagens)).toBe(81.0)
  })
  it('sem pesagens é null', () => {
    expect(pesoAtual([])).toBeNull()
  })
})

describe('variacaoTotal', () => {
  it('é a diferença entre última e primeira', () => {
    expect(variacaoTotal(pesagens)).toBe(-1)
  })
  it('é positiva quando engorda', () => {
    expect(
      variacaoTotal([
        { data: '2026-01-01', pesoKg: 70 },
        { data: '2026-02-01', pesoKg: 71.5 },
      ]),
    ).toBe(1.5)
  })
  it('com menos de duas pesagens é null', () => {
    expect(variacaoTotal([{ data: '2026-01-01', pesoKg: 70 }])).toBeNull()
  })
})

describe('variacao30', () => {
  it('compara com a pesagem mais próxima de 30 dias atrás', () => {
    const lista = [
      { data: '2026-11-07', pesoKg: 84 },
      { data: '2026-12-07', pesoKg: 82 },
    ]
    expect(variacao30(lista, '2026-12-07')).toBe(-2)
  })
  it('aceita tolerância de 7 dias', () => {
    const lista = [
      { data: '2026-11-01', pesoKg: 84 },
      { data: '2026-12-07', pesoKg: 85 },
    ]
    expect(variacao30(lista, '2026-12-07')).toBe(1)
  })
  it('sem pesagem na janela é null', () => {
    const lista = [
      { data: '2026-09-01', pesoKg: 84 },
      { data: '2026-12-07', pesoKg: 82 },
    ]
    expect(variacao30(lista, '2026-12-07')).toBeNull()
  })
  it('com menos de duas pesagens é null', () => {
    expect(variacao30([{ data: '2026-12-07', pesoKg: 82 }], '2026-12-07')).toBeNull()
  })
})

describe('faltaMeta', () => {
  it('positivo quando ainda está acima da meta', () => {
    expect(faltaMeta(82.4, 80)).toBe(2.4)
  })
  it('negativo quando passou da meta', () => {
    expect(faltaMeta(78, 80)).toBe(-2)
  })
  it('sem meta é null', () => {
    expect(faltaMeta(80, null)).toBeNull()
  })
})
