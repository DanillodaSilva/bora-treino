import { describe, expect, it } from 'vitest'
import { esquemaPerfil } from '@/lib/perfil'

const base = {
  nome: 'Dani',
  nascimento: '',
  alturaCm: 178,
  pesoMetaKg: null,
  objetivo: 'hipertrofia' as const,
  diasPorSemana: 3,
  experiencia: 'intermediario' as const,
  nomeMascote: 'Capi',
}

describe('limites do perfil', () => {
  it('aceita o cadastro válido', () => {
    expect(esquemaPerfil.safeParse(base).success).toBe(true)
  })

  it.each([
    ['altura abaixo de 120', { alturaCm: 119 }],
    ['altura acima de 230', { alturaCm: 231 }],
    ['meta acima de 300', { pesoMetaKg: 301 }],
    ['nome vazio', { nome: '  ' }],
    ['mascote com mais de 20 letras', { nomeMascote: 'a'.repeat(21) }],
    ['nascimento antes de 1920', { nascimento: '1919-12-31' }],
    ['8 dias por semana', { diasPorSemana: 8 }],
  ])('recusa %s', (_, mudanca) => {
    expect(esquemaPerfil.safeParse({ ...base, ...mudanca }).success).toBe(false)
  })
})
