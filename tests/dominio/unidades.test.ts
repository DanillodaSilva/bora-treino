import { describe, expect, it } from 'vitest'
import { fmtPlacas } from '@/dominio/formatos'
import { sugestaoCarga, textoUltima } from '@/dominio/progressao'
import {
  cargaDaSerie,
  cargaDeReserva,
  configDaChave,
  fmtNaUnidade,
  KG,
  naUnidade,
  planoNaUnidade,
} from '@/dominio/unidades'

const placas = { unidade: 'placa' as const, kgPorPlaca: null }
const plano = { series: 3, repsMin: 10, repsMax: 12, cargaInicialKg: 40, incrementoKg: 2.5 }

describe('unidades', () => {
  it('sem configuração o exercício fica em kg', () => {
    expect(configDaChave(undefined, 'remada')).toEqual(KG)
    expect(configDaChave({ unidades: { remada: placas } }, 'remada')).toEqual(placas)
  })

  it('em kg grava a carga e limpa as placas', () => {
    expect(cargaDaSerie(42.5, KG)).toEqual({ cargaKg: 42.5, placas: null })
  })

  it('em placas sem peso da placa não grava kg', () => {
    expect(cargaDaSerie(5, placas)).toEqual({ placas: 5, cargaKg: null })
  })

  it('em placas com peso da placa calcula os kg', () => {
    expect(cargaDaSerie(5, { unidade: 'placa', kgPorPlaca: 7.5 })).toEqual({
      placas: 5,
      cargaKg: 37.5,
    })
  })

  it('arredonda e limita as placas entre 0 e 50', () => {
    expect(cargaDaSerie(2.6, placas).placas).toBe(3)
    expect(cargaDaSerie(80, placas).placas).toBe(50)
    expect(cargaDaSerie(-2, placas).placas).toBe(0)
    expect(cargaDaSerie(null, placas)).toEqual({ placas: null, cargaKg: null })
  })

  it('lê as séries em placas e ignora as antigas em kg', () => {
    const series = [
      { cargaKg: 40, reps: 10 },
      { cargaKg: null, placas: 6, reps: 12 },
    ]
    expect(naUnidade(series, 'placa').map((s) => s.cargaKg)).toEqual([null, 6])
    expect(naUnidade(series, 'kg')).toBe(series)
  })

  it('formata placas no singular e no plural', () => {
    expect(fmtPlacas(1)).toBe('1 placa')
    expect(fmtPlacas(6)).toBe('6 placas')
    expect(fmtNaUnidade('kg')(20)).toBe('20 kg')
  })

  it('sugere uma placa a mais quando bate as repetições máximas', () => {
    const ultima = naUnidade(
      [1, 2, 3].map(() => ({ cargaKg: null, placas: 5, reps: 12, feita: true })),
      'placa',
    )
    const s = sugestaoCarga(ultima, planoNaUnidade(plano, 'placa'), fmtPlacas)
    expect(s).toEqual({ tipo: 'subir', cargaKg: 6, texto: 'Tente 6 placas' })
    expect(textoUltima(ultima, fmtPlacas)).toBe('5 placas × 12, 12, 12')
  })

  it('em placas o plano não usa a carga inicial em kg', () => {
    expect(planoNaUnidade(plano, 'placa')).toMatchObject({ cargaInicialKg: null, incrementoKg: 1 })
    expect(planoNaUnidade(plano, 'kg')).toBe(plano)
  })
  it('a reserva é a última carga maior que zero, convertida para placas quando dá', () => {
    const historico = [
      { cargaKg: 40, placas: null },
      { cargaKg: 45, placas: null },
      { cargaKg: null, placas: null },
      { cargaKg: 0, placas: null },
    ]
    expect(cargaDeReserva(historico, KG)).toBe(45)
    expect(cargaDeReserva(historico, { unidade: 'placa', kgPorPlaca: 5 })).toBe(9)
    expect(cargaDeReserva(historico, { unidade: 'placa', kgPorPlaca: null })).toBeNull()
    expect(
      cargaDeReserva([{ cargaKg: null, placas: 6 }], { unidade: 'placa', kgPorPlaca: null }),
    ).toBe(6)
    expect(cargaDeReserva([], KG)).toBeNull()
  })
})
