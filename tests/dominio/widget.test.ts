import { describe, expect, it } from 'vitest'
import { extrairSvg, resolverVariaveis } from '@/app/capiPng'
import { montarDadosWidget } from '@/dominio/widget'
import type { DiaSemana } from '@/tipos'

const treinos = [
  { id: 'a', letra: 'A', nome: 'Peito e tríceps', dias: [1, 4] as DiaSemana[], ordem: 0 },
  { id: 'b', letra: 'B', nome: 'Costas e bíceps', dias: [2] as DiaSemana[], ordem: 1 },
]

describe('widget', () => {
  it('monta a semana da ficha e o que aconteceu hoje', () => {
    const dados = montarDadosWidget({
      treinos,
      sessoes: [
        { data: '2026-12-14', status: 'concluida', nomeTreino: 'Treino A' },
        { data: '2026-12-13', status: 'concluida', nomeTreino: 'Treino B' },
        { data: '2026-12-01', status: 'concluida', nomeTreino: 'Treino A' },
        { data: '2026-12-14', status: 'em_andamento', nomeTreino: 'Treino extra' },
      ],
      diasPorSemana: 3,
      hoje: '2026-12-14',
      capiPng: 'abc',
    })
    expect(dados.versao).toBe(1)
    expect(dados.semana['1']).toEqual({ letra: 'A', nome: 'Peito e tríceps' })
    expect(dados.semana['2']).toEqual({ letra: 'B', nome: 'Costas e bíceps' })
    expect(dados.semana['3']).toBeNull()
    expect(dados.semana['7']).toBeNull()
    expect(dados.emAndamento).toEqual({ data: '2026-12-14', nome: 'Treino extra' })
    expect(dados.feitoEm).toEqual(['2026-12-13', '2026-12-14'])
    expect(dados.capiPng).toBe('abc')
    expect(dados).not.toHaveProperty('ajustes')
    expect(JSON.parse(JSON.stringify(dados))).toEqual(dados)
  })

  it('treino que mudou de dia vira ajuste da data, só de hoje em diante', () => {
    const base = { treinos, sessoes: [], diasPorSemana: 3, hoje: '2026-12-15', capiPng: '' }
    const em = '2026-12-14T10:00:00.000Z'
    const dados = montarDadosWidget({
      ...base,
      trocas: [
        { treinoId: 'a', de: '2026-12-14', para: '2026-12-16', em },
        { treinoId: 'b', de: '2026-12-15', para: '2026-12-19', em },
        { treinoId: 'a', de: '2026-12-17', para: null, em },
      ],
    })
    expect(dados.ajustes).toEqual({
      '2026-12-15': null,
      '2026-12-16': { letra: 'A', nome: 'Peito e tríceps' },
      '2026-12-19': { letra: 'B', nome: 'Costas e bíceps' },
    })
    expect(dados.semana['2']).toEqual({ letra: 'B', nome: 'Costas e bíceps' })
    const daOutraFicha = montarDadosWidget({
      ...base,
      trocas: [{ treinoId: 'velho', de: '2026-12-15', para: '2026-12-16', em }],
    })
    expect(daOutraFicha.ajustes?.['2026-12-15']).toEqual(dados.semana['2'])
  })

  it('sem ficha e sem treinos', () => {
    const dados = montarDadosWidget({
      treinos: [],
      sessoes: [],
      diasPorSemana: 3,
      hoje: '2026-12-14',
      capiPng: '',
    })
    expect(Object.values(dados.semana).every((t) => t === null)).toBe(true)
    expect(dados.emAndamento).toBeNull()
    expect(dados.sequencia).toBe(0)
  })

  it('a Capi vira SVG puro, com as cores resolvidas', () => {
    const cores: Record<string, string> = { '--capi-pelo': '#a0522d', '--cor': 'var(--capi-pelo)' }
    const svg = resolverVariaveis(
      '<svg><path fill="var(--capi-pelo)"/><path fill="var(--sem, #fff)"/><path fill="var(--nada)"/></svg>',
      (nome) => cores[nome] ?? '',
    )
    expect(svg).toBe(
      '<svg><path fill="#a0522d"/><path fill="#fff"/><path fill="transparent"/></svg>',
    )
    expect(extrairSvg('<div><svg viewBox="0 0 1 1"><g/></svg></div>')).toBe(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><g/></svg>',
    )
    expect(extrairSvg('<div>nada</div>')).toBeNull()
  })
})
