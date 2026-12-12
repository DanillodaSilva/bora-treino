import { describe, expect, it } from 'vitest'
import { novaQueda, quedaCom } from '@/dominio/quedas'
import { falaDaSerie, partesDaSerie } from '@/dominio/textoSerie'
import { KG } from '@/dominio/unidades'

const placa = { unidade: 'placa' as const, kgPorPlaca: 5 }
const corpo = { unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo: 100 }

describe('quedas', () => {
  it('em kg, 80% da carga no múltiplo mais próximo do passo', () => {
    const serie = { cargaKg: 60, reps: 10 }
    expect(novaQueda(serie, KG, 2.5)).toEqual({ cargaKg: 47.5, reps: 10 })
    expect(novaQueda({ ...serie, quedas: [{ cargaKg: 47.5, reps: 8 }] }, KG, 2.5)).toEqual({
      cargaKg: 37.5,
      reps: 10,
    })
    expect(novaQueda({ cargaKg: null, reps: 10 }, KG, 2.5)).toEqual({ cargaKg: null, reps: 10 })
  })

  it('em placas, arredonda e nunca fica abaixo de 1', () => {
    expect(novaQueda({ cargaKg: 30, placas: 6, reps: 12 }, placa, 2.5)).toEqual({
      cargaKg: 25,
      placas: 5,
      reps: 12,
    })
    expect(novaQueda({ cargaKg: 5, placas: 1, reps: 12 }, placa, 2.5).placas).toBe(1)
  })

  it('no peso do corpo, tira o lastro; sem lastro, soma 10 kg de ajuda', () => {
    const base = { corpoKg: 80, reps: 8 }
    expect(novaQueda({ ...base, ajusteKg: 10, cargaKg: 90 }, corpo, 2.5)).toEqual({
      cargaKg: 80,
      ajusteKg: 0,
      reps: 8,
    })
    expect(novaQueda({ ...base, ajusteKg: 0, cargaKg: 80 }, corpo, 2.5)).toEqual({
      cargaKg: 70,
      ajusteKg: -10,
      reps: 8,
    })
  })

  it('repete a da última vez quando existe', () => {
    const antes = { cargaKg: 50, reps: 7 }
    expect(novaQueda({ cargaKg: 60, reps: 10 }, KG, 2.5, antes)).toEqual(antes)
    expect(quedaCom({ cargaKg: 60, reps: 10 }, KG, 40, 6)).toEqual({ cargaKg: 40, reps: 6 })
  })

  it('aparece na linha fechada e na fala', () => {
    const serie = { cargaKg: 60, reps: 10, quedas: [{ cargaKg: 47.5, reps: 8 }] }
    expect(partesDaSerie(serie, KG)).toEqual({
      carga: '60 kg',
      quantidade: '10',
      quedas: ['47,5 × 8'],
    })
    expect(falaDaSerie(serie, KG)).toBe('60 kg, 10 repetições, 1 queda')
  })
})
