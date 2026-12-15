import { describe, expect, it } from 'vitest'
import { somarDias } from '@/dominio/datas'
import {
  cargaParaRecomecar,
  exercicioParado,
  faixaNova,
  recomecoVigente,
  semanaLeveEm,
} from '@/dominio/estagnacao'
import { prepararSeries } from '@/dominio/prepararSeries'
import type { PontoExercicio } from '@/dominio/progressao'
import { KG } from '@/dominio/unidades'

const HOJE = '2026-12-12'

function pontos(lista: [diasAtras: number, e1rm: number][]): PontoExercicio[] {
  return lista.map(([dias, e1rm]) => ({
    sessaoId: `s${dias}`,
    data: somarDias(HOJE, -dias),
    e1rm,
    cargaKg: e1rm,
    volumeKg: 0,
    series: [],
    recorde: null,
  }))
}

const ANTES: [number, number][] = [
  [60, 88],
  [45, 90],
  [30, 89],
]
const JANELA: [number, number][] = [
  [24, 88],
  [17, 90],
  [10, 89.5],
  [3, 90],
]
const base = { pontos: pontos([...ANTES, ...JANELA]), hoje: HOJE }

describe('exercício parado', () => {
  it('avisa quando 4 semanas não passam da melhor marca anterior', () => {
    expect(exercicioParado(base)).toMatchObject({ melhor: 90, recente: 90, sessoes: 4 })
  })

  it('não avisa se a carga subiu, se treinou pouco ou se falta histórico', () => {
    const com = (lista: [number, number][]) => exercicioParado({ ...base, pontos: pontos(lista) })
    expect(com([...ANTES, ...JANELA.slice(0, 3), [3, 90.5]])).toBeNull()
    expect(com([...ANTES, ...JANELA.slice(1)])).toBeNull()
    expect(com([...ANTES.slice(2), ...JANELA])).toBeNull()
  })

  it('respeita os 28 dias de silêncio, a semana leve e a mudança de repetições', () => {
    expect(exercicioParado({ ...base, ignoradaEm: somarDias(HOJE, -10) })).toBeNull()
    expect(exercicioParado({ ...base, ignoradaEm: somarDias(HOJE, -28) })).not.toBeNull()
    expect(exercicioParado({ ...base, semanaLeve: true })).toBeNull()
    expect(exercicioParado({ ...base, mudouEm: somarDias(HOJE, -10) })).toBeNull()
    expect(exercicioParado({ ...base, mudouEm: somarDias(HOJE, -28) })).not.toBeNull()
  })

  it('treino da semana leve não entra na conta', () => {
    const leves = base.pontos.map((p, i) => (i === 6 ? { ...p, leve: true as const } : p))
    expect(exercicioParado({ ...base, pontos: leves })).toBeNull()
  })
})

describe('repetições novas', () => {
  it('troca a faixa conforme o tipo do exercício', () => {
    expect(faixaNova('Supino reto com barra', 12)).toEqual({ min: 6, max: 8 })
    expect(faixaNova('Supino reto com barra', 5)).toEqual({ min: 10, max: 12 })
    expect(faixaNova('Rosca direta com barra', 12)).toEqual({ min: 12, max: 15 })
    expect(faixaNova('Rosca direta com barra', 15)).toEqual({ min: 8, max: 10 })
    expect(faixaNova('Exercício inventado', 10)).toEqual({ min: 12, max: 15 })
    expect(faixaNova('Supino reto com barra', null)).toBeNull()
  })

  it('calcula a carga para recomeçar, sempre para baixo', () => {
    expect(cargaParaRecomecar(90, 8, 2.5, KG)).toBe(70)
    expect(cargaParaRecomecar(30, 15, 2.5, KG)).toBe(20)
    expect(cargaParaRecomecar(140, 12, 2.5, KG)).toBe(100)
    expect(cargaParaRecomecar(2, 15, 2.5, KG)).toBe(2.5)
    const placa = { unidade: 'placa' as const, kgPorPlaca: 5 }
    expect(cargaParaRecomecar(90, 8, 2.5, placa)).toBe(14)
  })

  it('o recomeço vale até o primeiro treino a partir da data', () => {
    const plano = { recomecarCom: { valor: 70, desde: HOJE } }
    expect(recomecoVigente(plano, null)).toBe(70)
    expect(recomecoVigente(plano, '2026-12-11')).toBe(70)
    expect(recomecoVigente(plano, HOJE)).toBeNull()
    expect(recomecoVigente({}, null)).toBeNull()
  })
})

describe('prepararSeries', () => {
  const plano = {
    series: 4,
    repsMin: 8,
    repsMax: 12,
    cargaInicialKg: 40,
    incrementoKg: 2.5,
  }
  const ultimas = [0, 1, 2, 3].map((ordem) => ({ ordem, cargaKg: 60, reps: 10 }))
  const contexto = { ultimas, ultimaData: '2026-12-10', config: KG }

  it('sem mudança nenhuma repete a última vez', () => {
    const series = prepararSeries(plano, contexto)
    expect(series).toHaveLength(4)
    expect(series[0]).toMatchObject({ cargaKg: 60, reps: 10 })
    expect(series[0].leve).toBeUndefined()
  })

  it('semana leve: 10% menos carga e 1 série a menos', () => {
    const series = prepararSeries(plano, { ...contexto, semanaLeve: true })
    expect(series).toHaveLength(3)
    expect(series[0]).toMatchObject({ cargaKg: 52.5, reps: 10, leve: true })
  })

  it('semana leve em placas, com 2 séries', () => {
    const series = prepararSeries(
      { ...plano, series: 2 },
      {
        ultimas: [{ ordem: 0, cargaKg: null, placas: 10, reps: 10 }],
        ultimaData: '2026-12-10',
        config: { unidade: 'placa', kgPorPlaca: null },
        semanaLeve: true,
      },
    )
    expect(series.map((s) => s.placas)).toEqual([9, 9])
  })

  it('semana leve nunca zera a carga', () => {
    const pouca = [{ ordem: 0, cargaKg: 2.5, reps: 10 }]
    const series = prepararSeries(plano, { ...contexto, ultimas: pouca, semanaLeve: true })
    expect(series[0].cargaKg).toBe(2.5)
  })

  it('recomeço: usa a carga nova e depois volta ao normal', () => {
    const mudado = { ...plano, repsMin: 6, repsMax: 8, recomecarCom: { valor: 70, desde: HOJE } }
    expect(prepararSeries(mudado, contexto)[0]).toMatchObject({ cargaKg: 70, reps: 8 })
    const depois = prepararSeries(mudado, { ...contexto, ultimaData: HOJE })
    expect(depois[0].cargaKg).toBe(60)
  })

  it('peso do corpo não entra na semana leve', () => {
    const series = prepararSeries(plano, {
      ultimas: [],
      ultimaData: null,
      config: { unidade: 'corpo', kgPorPlaca: null, pctCorpo: 100 },
      semanaLeve: true,
    })
    expect(series).toHaveLength(4)
    expect(series[0].leve).toBeUndefined()
  })

  it('acha a semana leve pela data', () => {
    const semanas = [{ chave: 'supino', de: HOJE, ate: '2026-12-18' }]
    expect(semanaLeveEm(semanas, 'supino', '2026-12-18')).not.toBeNull()
    expect(semanaLeveEm(semanas, 'supino', '2026-12-19')).toBeNull()
    expect(semanaLeveEm(semanas, 'remada', HOJE)).toBeNull()
  })
})
