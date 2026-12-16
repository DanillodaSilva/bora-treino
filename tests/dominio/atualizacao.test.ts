import { describe, expect, it } from 'vitest'
import {
  avisar,
  lerPublicada,
  precisaConsultar,
  tamanhoEmMb,
  temNova,
  type Consulta,
} from '@/dominio/atualizacao'
import { VERSAO_FALSA } from '@/nativo/atualizacaoFalsa'

const HOJE = '2026-12-16'
const consulta: Consulta = {
  dia: HOJE,
  ligada: true,
  sdk: 34,
  instalada: { versao: '2.1.0', versionCode: 17 },
  publicada: { ...VERSAO_FALSA, versionCode: 18 },
}
const momento = { avisadaEm: null, hoje: HOJE, emAndamento: false, rota: '/' }

describe('versão publicada', () => {
  it('aceita o versao.json do site e recusa o que veio torto', () => {
    expect(lerPublicada(JSON.stringify(VERSAO_FALSA))).toEqual(VERSAO_FALSA)
    const ruins = [
      null,
      '',
      '<html>',
      '{}',
      JSON.stringify({ ...VERSAO_FALSA, sha256: 'ABC' }),
      JSON.stringify({ ...VERSAO_FALSA, novidades: [] }),
      JSON.stringify({ ...VERSAO_FALSA, novidades: ['a'.repeat(81)] }),
    ]
    for (const texto of ruins) expect(lerPublicada(texto)).toBeNull()
  })

  it('só é nova com versionCode maior e num Android que aguenta', () => {
    expect(temNova(consulta)).toBe(true)
    expect(temNova({ ...consulta, instalada: { versao: '2.2.0', versionCode: 18 } })).toBe(false)
    expect(temNova({ ...consulta, instalada: { versao: '2.3.0', versionCode: 19 } })).toBe(false)
    expect(temNova({ ...consulta, sdk: 25 })).toBe(false)
    expect(temNova({ ...consulta, publicada: null })).toBe(false)
    expect(temNova(null)).toBe(false)
  })

  it('arredonda o tamanho para cima', () => {
    expect(tamanhoEmMb(8_000_000)).toBe('8 MB')
  })
})

describe('quando avisar', () => {
  it('avisa uma vez por dia', () => {
    expect(avisar(consulta, momento)).toBe(true)
    expect(avisar(consulta, { ...momento, avisadaEm: HOJE })).toBe(false)
    expect(avisar(consulta, { ...momento, avisadaEm: HOJE, hoje: '2026-12-17' })).toBe(true)
  })

  it('uma versão ainda mais nova no mesmo dia não fura o "Agora não"', () => {
    const outra = { ...consulta, publicada: { ...VERSAO_FALSA, versionCode: 30 } }
    expect(avisar(outra, { ...momento, avisadaEm: HOJE })).toBe(false)
  })

  it('espera o treino acabar e só aparece nas 5 abas', () => {
    expect(avisar(consulta, { ...momento, emAndamento: true })).toBe(false)
    expect(avisar(consulta, { ...momento, rota: '/sessao/1' })).toBe(false)
    expect(avisar(consulta, { ...momento, rota: '/progresso' })).toBe(true)
  })

  it('consulta de novo no outro dia ou quando o app mudou de versão', () => {
    expect(precisaConsultar(null, HOJE, '2.1.0')).toBe(true)
    expect(precisaConsultar(consulta, HOJE, '2.1.0')).toBe(false)
    expect(precisaConsultar(consulta, '2026-12-17', '2.1.0')).toBe(true)
    expect(precisaConsultar(consulta, HOJE, '2.2.0')).toBe(true)
  })
})
