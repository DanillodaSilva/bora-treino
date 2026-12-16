import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DesenhoCenario, temCenario } from '@/components/capi/cenarios'
import { CENARIOS, ITENS_DA_DUPLA } from '@/dominio/loja'

const TODOS = [...CENARIOS, ...ITENS_DA_DUPLA.filter((i) => i.encaixe === 'cenario')]
const FORMAS = 'rect, circle, ellipse, path, polygon'

describe('desenho dos cenários', () => {
  it('todo cenário da loja tem desenho, e só eles', () => {
    expect(TODOS).toHaveLength(9)
    expect(TODOS.every((c) => temCenario(c.id))).toBe(true)
    expect(temCenario('cenario-vulcao')).toBe(false)
    expect(temCenario(undefined)).toBe(false)
  })

  it.each(TODOS.map((c) => [c.nome, c.id]))('%s tem até 40 formas e fica calado', (_, id) => {
    for (const tema of ['claro', 'escuro'] as const) {
      const { container } = render(<DesenhoCenario id={id} tema={tema} />)
      const svg = container.querySelector('svg')!
      expect(svg).toHaveAttribute('aria-hidden', 'true')
      expect(svg.querySelectorAll(FORMAS).length).toBeLessThanOrEqual(41)
      expect(svg.querySelector('text, linearGradient, animate')).toBeNull()
    }
  })
})
