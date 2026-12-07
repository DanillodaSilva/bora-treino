import { cn } from '@/lib/utils'

describe('cn', () => {
  it('junta classes e resolve conflitos do Tailwind', () => {
    const oculto = false
    expect(cn('p-2', oculto && 'hidden', 'p-4')).toBe('p-4')
  })
})
