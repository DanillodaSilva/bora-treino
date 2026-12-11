import { describe, expect, it } from 'vitest'
import { CATALOGO, equivalentes, noCatalogo } from '@/dominio/equivalentes'

describe('equivalentes', () => {
  it('o catálogo tem cerca de 60 exercícios sem chave repetida', () => {
    expect(CATALOGO.length).toBeGreaterThanOrEqual(60)
    expect(new Set(CATALOGO.map((e) => e.chave)).size).toBe(CATALOGO.length)
  })

  it('parecidos do supino reto com barra trazem outro equipamento primeiro', () => {
    const { parecidos, mesmoMusculo } = equivalentes('Supino reto com barra')
    expect(parecidos.slice(0, 3).map((e) => e.nome)).toEqual([
      'Supino reto com halteres',
      'Supino máquina',
      'Supino no smith',
    ])
    expect(parecidos.every((e) => e.padrao === 'empurrar_horizontal')).toBe(true)
    expect(parecidos.length).toBeLessThanOrEqual(6)
    expect(
      mesmoMusculo.every((e) => e.grupo === 'peito' && e.padrao !== 'empurrar_horizontal'),
    ).toBe(true)
  })

  it('rosca scott, fora do catálogo, só tem mesmo músculo', () => {
    expect(noCatalogo('Rosca scott')).toBeNull()
    const { parecidos, mesmoMusculo } = equivalentes('Rosca scott')
    expect(parecidos).toEqual([])
    expect(mesmoMusculo.length).toBeGreaterThan(0)
    expect(mesmoMusculo.every((e) => e.grupo === 'biceps')).toBe(true)
  })

  it('aceita o nome curto que as fichas costumam usar', () => {
    expect(noCatalogo('supino reto')?.nome).toBe('Supino reto com barra')
    expect(noCatalogo('  Leg Press ')?.nome).toBe('Leg press')
  })
})
