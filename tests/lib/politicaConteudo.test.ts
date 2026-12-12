import { describe, expect, it } from 'vitest'
import { politicaConteudo } from '@/lib/politicaConteudo'

const regra = (csp: string, nome: string) => csp.split('; ').find((r) => r.startsWith(`${nome} `))

describe('política de conteúdo do build', () => {
  it('libera só o endereço da nuvem para conexões', () => {
    const csp = politicaConteudo('https://projeto.supabase.co/qualquer/coisa')
    expect(regra(csp, 'connect-src')).toBe("connect-src 'self' https://projeto.supabase.co")
    expect(regra(csp, 'script-src')).toBe("script-src 'self'")
  })

  it('deixa mostrar a foto da conta do Google', () => {
    expect(regra(politicaConteudo(), 'img-src')).toContain('https://*.googleusercontent.com')
  })

  it('sem nuvem configurada, fica só com o próprio app', () => {
    expect(regra(politicaConteudo(), 'connect-src')).toBe("connect-src 'self'")
  })
})
