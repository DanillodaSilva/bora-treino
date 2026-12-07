import { cn } from '@/lib/utils'

describe('cn', () => {
  it('junta classes e resolve conflitos do Tailwind', () => {
    const oculto = false
    expect(cn('p-2', oculto && 'hidden', 'p-4')).toBe('p-4')
  })
})

describe('cn com a escala de texto do Bora', () => {
  it('mantém o tamanho e a cor juntos', () => {
    expect(cn('text-accent-text', 'text-body')).toBe('text-accent-text text-body')
    expect(cn('text-heading', 'text-muted-foreground')).toBe('text-heading text-muted-foreground')
  })
  it('resolve conflito entre dois tamanhos', () => {
    expect(cn('text-body', 'text-heading')).toBe('text-heading')
  })
})
