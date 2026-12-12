import { describe, expect, it } from 'vitest'
import {
  normalizarCarga,
  normalizarData,
  normalizarDescanso,
  normalizarDias,
  normalizarReps,
  normalizarSeries,
  novosAvisos,
  soDias,
} from '@/importacao/normalizar'

describe('normalização da tabela 6.4', () => {
  it.each([
    ['10', 10, 10],
    ['8-10', 8, 10],
    ['8 a 10', 8, 10],
    ['8–10', 8, 10],
    ['8/10', 8, 10],
  ])('repetições "%s"', (texto, min, max) => {
    expect(normalizarReps(texto)).toEqual({ repsMin: min, repsMax: max, repsTexto: null })
  })

  it.each(['até a falha', 'falha', 'máx'])('repetições "%s" viram texto', (texto) => {
    expect(normalizarReps(texto)).toEqual({ repsMin: null, repsMax: null, repsTexto: texto })
  })

  it.each([
    ['45s', 45, 45],
    ['45 s', 45, 45],
    ['45 seg', 45, 45],
    ['45 segundos', 45, 45],
    ['30-45s', 30, 45],
    ['30 a 45 seg', 30, 45],
    ['1 min', 60, 60],
    ['1min', 60, 60],
    ['1:30', 90, 90],
    ['1min30', 90, 90],
    ['1-2 min', 60, 120],
    ['45-30s', 30, 45],
  ])('repetições "%s" viram tempo', (texto, segMin, segMax) => {
    expect(normalizarReps(texto)).toEqual({
      repsMin: null,
      repsMax: null,
      repsTexto: null,
      tipo: 'tempo',
      segMin,
      segMax,
    })
  })

  it.each(['20 min', '3s', '45s cada lado'])('"%s" continua em texto', (texto) => {
    expect(normalizarReps(texto)).toEqual({ repsMin: null, repsMax: null, repsTexto: texto })
  })

  it.each([
    ['90', 90],
    ['90s', 90],
    ['90 seg', 90],
    ['90"', 90],
    ['1:30', 90],
    ['1min30', 90],
    ["1'30", 90],
    ['2 min', 120],
    ['2min', 120],
  ])('descanso "%s"', (texto, seg) => {
    expect(normalizarDescanso(texto)).toBe(seg)
  })

  it.each([
    ['60', 60],
    ['60kg', 60],
    ['60 kg', 60],
    ['62,5', 62.5],
    ['62.5 kg', 62.5],
  ])('carga "%s"', (texto, kg) => {
    expect(normalizarCarga(texto)).toBe(kg)
  })

  it.each(['-', '', '  '])('"%s" vira nulo', (texto) => {
    expect(normalizarCarga(texto)).toBeNull()
    expect(normalizarDescanso(texto)).toBeNull()
    expect(normalizarSeries(texto)).toBeNull()
    expect(normalizarReps(texto)).toEqual({ repsMin: null, repsMax: null, repsTexto: null })
  })

  it.each([
    ['SEG, QUI', [1, 4]],
    ['segunda e quinta', [1, 4]],
    ['2ª e 5ª', [1, 4]],
    ['seg a qua', [1, 2, 3]],
    ['sábado', [6]],
    ['sab', [6]],
    ['sáb', [6]],
    ['domingo', [7]],
    ['dom', [7]],
    ['Segunda-feira / Quarta-feira', [1, 3]],
  ])('dias "%s"', (texto, dias) => {
    expect(normalizarDias(texto)).toEqual(dias)
  })

  it('descarta valores fora da faixa com aviso', () => {
    const avisos = novosAvisos()
    expect(normalizarSeries('12', 'Supino', avisos)).toBeNull()
    expect(normalizarReps('150', 'Supino', avisos).repsMax).toBeNull()
    expect(normalizarCarga('620', 'Supino', avisos)).toBeNull()
    expect(normalizarDescanso('900', 'Supino', avisos)).toBeNull()
    expect(avisos.lista).toHaveLength(4)
    expect(avisos.lista[0]).toContain('Supino')
  })
})

describe('apoio', () => {
  it('reconhece linha só de dias', () => {
    expect(soDias('Segunda e Quinta')).toBe(true)
    expect(soDias('SEG/QUI')).toBe(true)
    expect(soDias('Supino reto 4x10')).toBe(false)
  })
  it('lê data dd/mm/aaaa', () => {
    expect(normalizarData('01/12/2026')).toBe('2026-12-01')
    expect(normalizarData('31/02/2026')).toBeNull()
  })
})
