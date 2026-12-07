import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { BarraXp } from '@/components/shared/BarraXp'

describe('BarraXp', () => {
  it('mostra "10 / 80 XP"', () => {
    render(<BarraXp atual={10} total={80} />)
    expect(screen.getByText('10 / 80 XP')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '10')
  })
})
