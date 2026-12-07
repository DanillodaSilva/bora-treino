import {
  e1rm,
  ehRecorde,
  maximosAnteriores,
  melhorSerie,
  preencher,
  sugestaoCarga,
  textoUltima,
  volume,
  type PlanoBase,
} from '@/dominio/progressao'

const plano: PlanoBase = {
  series: 4,
  repsMin: 8,
  repsMax: 10,
  incrementoKg: 2.5,
  cargaInicialKg: null,
}

const feitas = (carga: number, reps: number[]) =>
  reps.map((r) => ({ cargaKg: carga as number | null, reps: r as number | null, feita: true }))

describe('e1rm', () => {
  it('calcula 80×8 como 101,5', () => {
    expect(e1rm(80, 8)).toBe(101.5)
  })
  it('calcula 100×5 como 116,5', () => {
    expect(e1rm(100, 5)).toBe(116.5)
  })
  it('calcula 60×12 como 84', () => {
    expect(e1rm(60, 12)).toBe(84)
  })
  it('retorna a própria carga com 1 repetição', () => {
    expect(e1rm(70, 1)).toBe(70)
  })
  it('retorna null acima de 12 repetições', () => {
    expect(e1rm(50, 15)).toBeNull()
  })
  it('retorna null com carga zero', () => {
    expect(e1rm(0, 10)).toBeNull()
  })
  it('retorna null com carga ou reps nulas', () => {
    expect(e1rm(null, 10)).toBeNull()
    expect(e1rm(60, null)).toBeNull()
    expect(e1rm(60, 0)).toBeNull()
  })
})

describe('volume', () => {
  it('soma só as séries feitas', () => {
    const series = [
      { cargaKg: 60, reps: 10, feita: true },
      { cargaKg: 60, reps: 10, feita: true },
      { cargaKg: 62.5, reps: 8, feita: true },
      { cargaKg: 62.5, reps: 8, feita: false },
    ]
    expect(volume(series)).toEqual({ volumeKg: 1700, repsTotal: 28 })
  })
  it('sem carga soma apenas as repetições', () => {
    const series = [
      { cargaKg: null, reps: 15, feita: true },
      { cargaKg: null, reps: 12, feita: true },
    ]
    expect(volume(series)).toEqual({ volumeKg: 0, repsTotal: 27 })
  })
})

describe('melhorSerie', () => {
  it('escolhe a de maior e1rm', () => {
    const a = { cargaKg: 80, reps: 5, feita: true }
    const b = { cargaKg: 70, reps: 10, feita: true }
    const c = { cargaKg: 100, reps: 3, feita: true }
    expect(melhorSerie([a, b, c])).toBe(c)
  })
  it('ignora séries não feitas', () => {
    const a = { cargaKg: 80, reps: 5, feita: true }
    const b = { cargaKg: 200, reps: 5, feita: false }
    expect(melhorSerie([a, b])).toBe(a)
  })
  it('retorna null sem séries feitas', () => {
    expect(melhorSerie([])).toBeNull()
    expect(melhorSerie([{ cargaKg: 10, reps: 10, feita: false }])).toBeNull()
  })
  it('sem e1rm escolhe a maior carga', () => {
    const a = { cargaKg: 40, reps: 20, feita: true }
    const b = { cargaKg: 50, reps: 15, feita: true }
    expect(melhorSerie([a, b])).toBe(b)
  })
  it('sem e1rm e com carga igual escolhe mais reps', () => {
    const a = { cargaKg: 50, reps: 15, feita: true }
    const b = { cargaKg: 50, reps: 20, feita: true }
    expect(melhorSerie([a, b])).toBe(b)
  })
})

describe('ehRecorde', () => {
  const anteriores = [{ cargaKg: 60, reps: 10 }]
  it('máximo anterior de e1rm é 80', () => {
    expect(maximosAnteriores(anteriores)).toEqual({ e1rm: 80, carga: 60 })
  })
  it('e1rm maior que o anterior é recorde', () => {
    expect(ehRecorde({ cargaKg: 62.5, reps: 10 }, anteriores)).toBe(true)
  })
  it('sem anteriores não é recorde', () => {
    expect(ehRecorde({ cargaKg: 100, reps: 10 }, [])).toBe(false)
  })
  it('carga maior que a maior anterior é recorde', () => {
    expect(ehRecorde({ cargaKg: 70, reps: 3 }, [{ cargaKg: 60, reps: 12 }])).toBe(true)
  })
  it('igual ao anterior não é recorde', () => {
    expect(ehRecorde({ cargaKg: 60, reps: 10 }, anteriores)).toBe(false)
  })
  it('carga com reps zeradas não é recorde por carga', () => {
    expect(ehRecorde({ cargaKg: 90, reps: 0 }, anteriores)).toBe(false)
  })
})

describe('sugestaoCarga', () => {
  it('sugere subir quando todas batem o máximo na mesma carga', () => {
    expect(sugestaoCarga(feitas(60, [10, 10, 10, 10]), plano)).toEqual({
      tipo: 'subir',
      cargaKg: 62.5,
      texto: 'Tente 62,5 kg',
    })
  })
  it('sugere manter quando alguma série fica abaixo do mínimo', () => {
    expect(sugestaoCarga(feitas(60, [10, 9, 8, 7]), plano)).toEqual({
      tipo: 'manter',
      cargaKg: 60,
      texto: 'Mantenha 60 kg',
    })
  })
  it('retorna null quando está no meio da faixa', () => {
    expect(sugestaoCarga(feitas(60, [10, 10, 9, 9]), plano)).toBeNull()
  })
  it('retorna null sem histórico', () => {
    expect(sugestaoCarga([], plano)).toBeNull()
  })
  it('não sobe com menos séries que o plano', () => {
    expect(sugestaoCarga(feitas(60, [10, 10, 10]), plano)).toBeNull()
  })
  it('não sobe com cargas diferentes', () => {
    const mista = [...feitas(60, [10, 10]), ...feitas(62.5, [10, 10])]
    expect(sugestaoCarga(mista, plano)).toBeNull()
  })
})

describe('preencher', () => {
  it('copia carga e reps da mesma série', () => {
    const ultimas = [
      { ordem: 2, cargaKg: 62.5, reps: 8 },
      { ordem: 1, cargaKg: 60, reps: 10 },
    ]
    expect(preencher({ ...plano, series: 2 }, ultimas)).toEqual([
      { cargaKg: 60, reps: 10 },
      { cargaKg: 62.5, reps: 8 },
    ])
  })
  it('repete a última série quando faltam anteriores', () => {
    const ultimas = [{ ordem: 1, cargaKg: 60, reps: 10 }]
    expect(preencher({ ...plano, series: 3 }, ultimas)).toEqual([
      { cargaKg: 60, reps: 10 },
      { cargaKg: 60, reps: 10 },
      { cargaKg: 60, reps: 10 },
    ])
  })
  it('sem histórico usa carga inicial e reps máximas', () => {
    const resultado = preencher({ ...plano, series: 3, cargaInicialKg: 20 }, [])
    expect(resultado).toHaveLength(3)
    expect(resultado[0]).toEqual({ cargaKg: 20, reps: 10 })
  })
  it('respeita a quantidade informada', () => {
    expect(preencher(plano, [], 2)).toHaveLength(2)
  })
})

describe('textoUltima', () => {
  it('formata carga e repetições', () => {
    expect(textoUltima(feitas(60, [10, 9]))).toBe('60 kg × 10, 9')
  })
  it('sem carga mostra só reps', () => {
    expect(textoUltima([{ cargaKg: null, reps: 15 }])).toBe('15 reps')
  })
  it('retorna null sem séries', () => {
    expect(textoUltima([])).toBeNull()
  })
})
