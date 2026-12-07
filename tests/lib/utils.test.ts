import { cn } from '@/lib/utils'

describe('cn', () => {
  it('junta classes e resolve conflitos do Tailwind', () => {
    expect(cn('p-2', false && 'hidden', 'p-4')).toBe('p-4')
  })
})
