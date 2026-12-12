import { describe, expect, it } from 'vitest'
import { GUIAS, guiaDoExercicio, poseDoGuia } from '@/components/capi/treino/guias'
import { noCatalogo } from '@/dominio/equivalentes'

const alturas = (nome: string, parte: string) => {
  const guia = GUIAS.find((g) => g.nome === nome)!
  return [0, 0.25, 0.5, 0.75, 1].map((t) => poseDoGuia(guia, t)[parte])
}

describe('guias da Capi', () => {
  it('são 20, com 3 dicas e 1 erro, e nomes do catálogo', () => {
    expect(GUIAS).toHaveLength(20)
    expect(new Set(GUIAS.map((g) => noCatalogo(g.nome)?.chave)).size).toBe(20)
    for (const g of GUIAS) {
      expect(noCatalogo(g.nome)?.nome, g.nome).toBe(g.nome)
      expect(g.dicas).toHaveLength(3)
      expect([...g.dicas, g.erro].every((t) => /^[A-ZÀ-Ú].+\.$/.test(t))).toBe(true)
      expect(guiaDoExercicio(g.nome)).toBe(g)
    }
  })

  it('acha pelo apelido e some quando o nome sai do catálogo', () => {
    expect(guiaDoExercicio('supino reto')?.nome).toBe('Supino reto com barra')
    expect(guiaDoExercicio('Máquina do canto')).toBeNull()
  })

  it('nenhuma parte fica sem posição no caminho', () => {
    for (const g of GUIAS)
      for (const t of [0, 0.3, 0.5, 0.8, 1])
        for (const p of Object.values(poseDoGuia(g, t)))
          expect([p.x, p.y, p.graus].every(Number.isFinite), g.nome).toBe(true)
  })

  it('os pés e as mãos de apoio não saem do lugar', () => {
    for (const nome of ['Agachamento livre', 'Levantamento terra', 'Stiff com barra'])
      for (const p of alturas(nome, 'pe')) {
        expect(p.x).toBeCloseTo(108, 0)
        expect(p.y).toBeCloseTo(203, 0)
      }
    for (const p of alturas('Flexão de braço', 'pe')) expect(p.x).toBeCloseTo(46, 5)
    for (const p of alturas('Flexão de braço', 'mao')) expect(p.y).toBeCloseTo(206, 0)
    for (const p of alturas('Barra fixa', 'mao')) expect(p.y).toBeCloseTo(48, 0)
  })
})
