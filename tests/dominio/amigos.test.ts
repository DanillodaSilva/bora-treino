import { describe, expect, it } from 'vitest'
import { destinoDoLink } from '@/app/linksBora'
import {
  type Amigo,
  erroDoApelido,
  extrairCodigo,
  montarCartao,
  ordenarAmigos,
  podeEntrar,
  textoAtualizado,
  textoSemana,
  visualConhecido,
} from '@/dominio/amigos'
import type { SessaoBase } from '@/dominio/estatisticas'
import { linkDoConvite } from '@/lib/links'

const HOJE = '2026-12-09'
const treino = (data: string) => ({ data, status: 'concluida' }) as SessaoBase
const cartao = (dias: string[], resto = {}) =>
  montarCartao({
    capi: 'Capi',
    estagio: 0,
    diasPorSemana: 3,
    sessoes: dias.map(treino),
    hoje: HOJE,
    ...resto,
  })
const amigo = (apelido: string, resto: Partial<Amigo>): Amigo => ({
  uid: apelido,
  apelido,
  capi: 'Capi',
  estagio: 1,
  visual: {},
  situacao: 'amigo',
  meta: 4,
  dias: 0,
  treinouHoje: false,
  semanas: 0,
  ...resto,
})

describe('convite', () => {
  it('acha o código em link, com traço e em minúsculas', () => {
    expect(extrairCodigo(linkDoConvite('ABCD2345'))).toBe('ABCD2345')
    expect(extrairCodigo(' abcd-2345 ')).toBe('ABCD2345')
    expect(extrairCodigo('bora://amigo/ABCD2345')).toBe('ABCD2345')
    expect(extrairCodigo('ABCD')).toBeNull()
    expect(extrairCodigo('')).toBeNull()
  })

  it('o link do app só abre com um código válido', () => {
    expect(destinoDoLink('bora://amigo/ABCD2345')).toEqual({ tipo: 'amigo', codigo: 'ABCD2345' })
    expect(destinoDoLink('bora://amigo/xx')).toBeNull()
    expect(destinoDoLink('bora://ficha/ABCD2345')).toEqual({ tipo: 'ficha', codigo: 'ABCD2345' })
    expect(destinoDoLink('bora://ficha/ABCD2345/x')).toBeNull()
  })
})

describe('entrada', () => {
  it('confere o apelido', () => {
    expect(erroDoApelido('João 2')).toBeNull()
    expect(erroDoApelido(' a ')).not.toBeNull()
    expect(erroDoApelido('a'.repeat(21))).not.toBeNull()
    expect(erroDoApelido('<b>oi')).not.toBeNull()
  })

  it('libera no dia em que completa 18 anos', () => {
    expect(podeEntrar('2008-12-09', HOJE)).toBe(true)
    expect(podeEntrar('2008-12-10', HOJE)).toBe(false)
    expect(podeEntrar(null, HOJE)).toBe(false)
  })
})

describe('cartão público', () => {
  it('leva só os campos combinados', () => {
    expect(Object.keys(cartao(['2026-12-08'])).sort()).toEqual(
      ['capi', 'dias', 'estagio', 'meta', 'semanas', 'semanasAte', 'visual'].sort(),
    )
  })

  it('manda os dias dos últimos 60 dias, sem repetir', () => {
    expect(cartao(['2026-12-08', '2026-12-08', '2026-12-07', '2026-08-01']).dias).toEqual([
      '2026-12-07',
      '2026-12-08',
    ])
  })

  it('a sequência vale mais uma semana quando a atual já foi cumprida', () => {
    expect(cartao(['2026-12-08']).semanasAte).toBe('2026-12-13')
    expect(cartao(['2026-12-07', '2026-12-08', '2026-12-09']).semanasAte).toBe('2026-12-20')
  })

  it('corta o nome longo da Capi e não manda item sem compra', () => {
    const c = cartao([], { capi: 'x'.repeat(40), visual: { cabeca: 'coroa' }, compras: [] })
    expect(c.capi).toHaveLength(20)
    expect(c.visual).toEqual({})
  })

  it('ignora item que este app não conhece', () => {
    expect(visualConhecido({ cabeca: 'coroa', mao: 'espada-9', corpo: 'coroa' })).toEqual({
      cabeca: 'coroa',
    })
    expect(visualConhecido({ cenario: 'cenario-lago' })).toEqual({ cenario: 'cenario-lago' })
    expect(visualConhecido({ cenario: 'cenario-vulcao' })).toEqual({})
    expect(visualConhecido('lixo')).toEqual({})
  })
})

describe('lista', () => {
  it('quem treinou hoje vem primeiro, depois quem está mais perto da meta', () => {
    const lista = [
      amigo('Zeca', { dias: 1 }),
      amigo('Ana', { dias: 1 }),
      amigo('Rui', { dias: 4 }),
      amigo('Bia', { dias: 1, treinouHoje: true }),
    ]
    expect(ordenarAmigos(lista).map((a) => a.apelido)).toEqual(['Bia', 'Rui', 'Ana', 'Zeca'])
  })

  it('escreve a semana e a hora da atualização', () => {
    expect(textoSemana(3, 4)).toBe('3 de 4 treinos nesta semana')
    expect(textoSemana(5, 4)).toBe('5 treinos nesta semana')
    const agora = new Date('2026-12-09T15:00:00Z')
    expect(textoAtualizado('2026-12-09T13:00:00Z', agora)).toBe('Atualizado há 2 horas')
    expect(textoAtualizado('2026-12-09T14:59:30Z', agora)).toBe('Atualizado agora')
    expect(textoAtualizado(null, agora)).toBe('')
  })
})
