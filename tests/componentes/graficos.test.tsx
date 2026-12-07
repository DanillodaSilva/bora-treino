import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MapaConstancia } from '@/components/graficos/MapaConstancia'
import { Mini } from '@/components/graficos/Mini'
import { marcasLimpas } from '@/components/graficos/tema'

describe('gráficos', () => {
  it('marcas do eixo em números redondos', () => {
    expect(marcasLimpas(1615)).toEqual([0, 500, 1000, 1500, 2000])
    expect(marcasLimpas(3)).toEqual([0, 1, 2, 3])
    expect(marcasLimpas(7)).toEqual([0, 2, 4, 6, 8])
    expect(marcasLimpas(0)).toEqual([0, 1])
  })

  it('mini gráfico só desenha com dois valores ou mais', () => {
    const { container, rerender } = render(<Mini valores={[50]} />)
    expect(container.querySelector('polyline')).toBeNull()
    rerender(<Mini valores={[50, 52, 55]} />)
    expect(container.querySelector('polyline')?.getAttribute('points')?.split(' ')).toHaveLength(3)
  })

  it('mapa de constância resume os dias treinados', () => {
    const dias = Array.from({ length: 14 }, (_, i) => ({
      data: `2026-11-${String(i + 2).padStart(2, '0')}`,
      estado: i % 3 === 0 ? ('treinou' as const) : ('descanso' as const),
    }))
    render(<MapaConstancia dias={dias} />)
    expect(
      screen.getByRole('figure', { name: 'Mapa de constância: 5 dias treinados em 2 semanas' }),
    ).toBeInTheDocument()
  })
})
