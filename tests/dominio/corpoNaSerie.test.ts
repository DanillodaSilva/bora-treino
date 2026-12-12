import { describe, expect, it } from 'vitest'
import { cargaDoCorpo, pctDoCorpo, pesoNaData, usaPesoDoCorpo } from '@/dominio/corpoNaSerie'
import { fmtAjuste, fmtTempo } from '@/dominio/formatos'
import { ajusteDaSerie, alvoDeTempo, formatoDaSerie } from '@/dominio/formatoSerie'
import { e1rm } from '@/dominio/progressao'
import {
  cargaDeReserva,
  converterSerie,
  naUnidade,
  noFormato,
  valorNaUnidade,
} from '@/dominio/unidades'
import { valoresDasSeries } from '@/dominio/valoresSerie'

const corpo = (pctCorpo = 100) => ({ unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo })
const plano = { series: 3, repsMin: 6, repsMax: 10, cargaInicialKg: null, incrementoKg: 2.5 }

describe('carga efetiva', () => {
  it('flexão com 65% de 82,4 kg conta 53,5 kg', () => {
    expect(cargaDoCorpo(82.4, 65, 0)).toEqual({ corpoKg: 53.5, ajusteKg: 0, cargaKg: 53.5 })
  })

  it('o lastro soma e o 1RM usa a carga efetiva', () => {
    const c = cargaDoCorpo(82.4, 65, 10)
    expect(c.cargaKg).toBe(63.5)
    expect(e1rm(c.cargaKg, 10)).toBe(84.5)
  })

  it('a ajuda do elástico diminui', () => {
    const c = cargaDoCorpo(82.4, 100, -20)
    expect(c).toEqual({ corpoKg: 82.5, ajusteKg: -20, cargaKg: 62.5 })
    expect(e1rm(c.cargaKg, 8)).toBe(79)
  })

  it('ajuda maior que o peso fica em zero', () => {
    expect(cargaDoCorpo(82.5, 100, -100).cargaKg).toBe(0)
  })

  it('sem pesagem não inventa carga', () => {
    expect(cargaDoCorpo(null, 100, 10)).toEqual({ corpoKg: null, ajusteKg: 10, cargaKg: null })
  })

  it('limita o ajuste a 150 kg para cada lado', () => {
    expect(cargaDoCorpo(80, 100, -400).ajusteKg).toBe(-150)
    expect(cargaDoCorpo(80, 100, 400).ajusteKg).toBe(150)
  })
})

describe('peso usado', () => {
  const p = (data: string, pesoKg: number) => ({ data, pesoKg })

  it('usa a pesagem mais recente até o dia do treino', () => {
    expect(pesoNaData([p('2026-12-10', 83), p('2026-12-01', 82)], '2026-12-09')).toBe(82)
  })

  it('sem pesagem antes, usa a primeira depois', () => {
    expect(pesoNaData([p('2026-12-12', 84), p('2026-12-10', 83)], '2026-12-05')).toBe(83)
    expect(pesoNaData([], '2026-12-05')).toBeNull()
  })
})

describe('quem conta o peso do corpo', () => {
  it('vem do catálogo, sem os exercícios por tempo', () => {
    expect(usaPesoDoCorpo('Barra fixa')).toBe(true)
    expect(usaPesoDoCorpo('Barra fixa com elástico')).toBe(true)
    expect(usaPesoDoCorpo('Prancha')).toBe(false)
    expect(usaPesoDoCorpo('Supino reto com barra')).toBe(false)
    expect(usaPesoDoCorpo('Exercício inventado')).toBe(false)
  })

  it('a parte do peso segue a tabela', () => {
    expect(pctDoCorpo('Flexão de braço')).toBe(65)
    expect(pctDoCorpo('Mergulho no banco')).toBe(60)
    expect(pctDoCorpo('Agachamento sem peso')).toBe(85)
    expect(pctDoCorpo('Afundo sem peso')).toBe(85)
    expect(pctDoCorpo('Elevação pélvica no chão')).toBe(50)
    expect(pctDoCorpo('Abdominal supra')).toBe(35)
    expect(pctDoCorpo('Elevação de pernas')).toBe(35)
    expect(pctDoCorpo('Mergulho nas paralelas')).toBe(100)
    expect(pctDoCorpo('Super-homem')).toBe(100)
  })
})

describe('formato da série', () => {
  it('sabe se é carga, corpo ou tempo', () => {
    expect(formatoDaSerie({})).toBe('carga')
    expect(formatoDaSerie({ ajusteKg: 0 })).toBe('corpo')
    expect(formatoDaSerie({ segundos: 45 })).toBe('tempo')
  })

  it('vale a carga gravada por um app antigo', () => {
    expect(ajusteDaSerie({ corpoKg: 82.5, ajusteKg: 0, cargaKg: 92.5 })).toBe(10)
    expect(ajusteDaSerie({ corpoKg: 82.5, ajusteKg: -100, cargaKg: 0 })).toBe(-100)
    expect(ajusteDaSerie({ corpoKg: 82.5, ajusteKg: 5, cargaKg: null })).toBe(5)
  })

  it('escreve o ajuste e o tempo', () => {
    expect([0, 10, -20].map(fmtAjuste)).toEqual(['Corpo', 'Corpo +10 kg', 'Corpo −20 kg'])
    expect([45, 60, 75].map(fmtTempo)).toEqual(['45 s', '1:00', '1:15'])
  })

  it('o alvo é o máximo, depois o mínimo, depois 30', () => {
    expect(alvoDeTempo({ segMin: 30, segMax: 45 })).toBe(45)
    expect(alvoDeTempo({ segMin: 40, segMax: null })).toBe(40)
    expect(alvoDeTempo(null)).toBe(30)
  })
})

describe('troca de unidade', () => {
  it('lê o ajuste e ignora séries de outro formato', () => {
    const series = [
      { cargaKg: 20, reps: 8 },
      { cargaKg: 92.5, corpoKg: 82.5, ajusteKg: 10, reps: 8 },
    ]
    expect(noFormato(series, 'corpo')).toEqual([series[1]])
    expect(naUnidade([series[1]], 'corpo')[0].cargaKg).toBe(10)
    expect(valorNaUnidade(series[1], 'corpo')).toBe(10)
    expect(cargaDeReserva(series, { unidade: 'kg', kgPorPlaca: null })).toBe(20)
    expect(cargaDeReserva(series, corpo())).toBe(10)
  })

  it('ao voltar para kg, só o lastro vira carga', () => {
    const kg = { unidade: 'kg' as const, kgPorPlaca: null }
    const serie = (ajusteKg: number) => ({ cargaKg: 82.5 + ajusteKg, corpoKg: 82.5, ajusteKg })
    expect(converterSerie(serie(10), kg)).toMatchObject({ cargaKg: 10, ajusteKg: null })
    expect(converterSerie(serie(0), kg).cargaKg).toBeNull()
    expect(converterSerie(serie(-20), kg).cargaKg).toBeNull()
  })

  it('de kg para o corpo, a carga só vira lastro quando a pessoa diz', () => {
    const serie = { cargaKg: 10 }
    expect(converterSerie(serie, corpo(), 82.4)).toMatchObject({ ajusteKg: 0, cargaKg: 82.5 })
    expect(converterSerie(serie, corpo(), 82.4, true)).toMatchObject({
      ajusteKg: 10,
      cargaKg: 92.5,
    })
  })
})

describe('valores das séries novas', () => {
  const ultima = { ordem: 0, cargaKg: 72.5, corpoKg: 82.5, ajusteKg: -10, reps: 9 }

  it('peso do corpo repete o ajuste da última vez, mesmo negativo', () => {
    const series = valoresDasSeries(plano, [ultima], corpo(), { pesoKg: 84 })
    expect(series).toHaveLength(3)
    expect(series[2]).toEqual({ corpoKg: 84, ajusteKg: -10, cargaKg: 74, placas: null, reps: 9 })
  })

  it('peso do corpo sem histórico começa em zero ou no lastro da ficha', () => {
    expect(valoresDasSeries(plano, [], corpo(), { pesoKg: 80 })[0]).toMatchObject({
      ajusteKg: 0,
      reps: 10,
    })
    const comLastro = { ...plano, cargaInicialKg: 5 }
    expect(valoresDasSeries(comLastro, [], corpo(), { pesoKg: 80 })[0].ajusteKg).toBe(5)
  })

  it('tempo usa a última vez ou o alvo, sem repetições', () => {
    const prancha = { ...plano, tipo: 'tempo' as const, segMin: 30, segMax: 45 }
    const kg = { unidade: 'kg' as const, kgPorPlaca: null }
    expect(valoresDasSeries(prancha, [], kg)[0]).toEqual({
      cargaKg: null,
      placas: null,
      reps: null,
      segundos: 45,
    })
    const emReps = { ordem: 0, cargaKg: null, reps: 40 }
    const feita = { ordem: 0, cargaKg: 5, reps: null, segundos: 52 }
    expect(valoresDasSeries(prancha, [emReps], kg)[0].segundos).toBe(45)
    expect(valoresDasSeries(prancha, [feita], corpo())[1]).toMatchObject({
      cargaKg: 5,
      segundos: 52,
    })
  })

  it('kg continua como antes, sem campos novos', () => {
    const kg = { unidade: 'kg' as const, kgPorPlaca: null }
    expect(valoresDasSeries(plano, [{ ordem: 0, cargaKg: 40, reps: 8 }], kg)[0]).toEqual({
      cargaKg: 40,
      placas: null,
      reps: 8,
    })
  })
})
