// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { ErroImportacao, MENSAGENS } from '@/importacao/extrairTexto'
import { lerPdf } from '@/importacao/lerPdf'
import type { Leitura } from '@/importacao/tipos'
import escaneada from '../fixtures/ficha-escaneada.pdf?inline'
import livre from '../fixtures/ficha-livre.pdf?inline'
import achatado from '../fixtures/ficha-modelo-achatado.pdf?inline'
import preenchido from '../fixtures/ficha-modelo-preenchido.pdf?inline'
import sintaxe from '../fixtures/ficha-sintaxe.pdf?inline'
import { pdfjsNode } from './pdfs'

vi.setConfig({ testTimeout: 30000 })

const FIXTURES: Record<string, string> = {
  'ficha-modelo-preenchido.pdf': preenchido,
  'ficha-modelo-achatado.pdf': achatado,
  'ficha-sintaxe.pdf': sintaxe,
  'ficha-livre.pdf': livre,
  'ficha-escaneada.pdf': escaneada,
}

async function ler(nome: string): Promise<Leitura> {
  const base64 = FIXTURES[nome].slice(FIXTURES[nome].indexOf(',') + 1)
  return lerPdf(
    Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)),
    pdfjsNode,
  )
}

function comparavel(l: Leitura) {
  return l.fonte.treinos.map((t) => ({
    nome: t.nome,
    dias: t.dias,
    exercicios: t.exercicios.map((e) => [
      e.nome,
      e.series,
      e.repsMin,
      e.repsMax,
      e.repsTexto ?? null,
      e.descansoSeg,
      e.cargaKg,
      e.observacao ?? null,
    ]),
  }))
}

const esperadoExemplo = comparavel({
  origem: 'modelo',
  fonte: FICHA_EXEMPLO,
  naoReconhecidas: [],
  avisos: [],
})

describe('fixtures de PDF gerados pelo script', () => {
  it('ficha-modelo-preenchido.pdf: igual à 6.6, campo a campo', async () => {
    const l = await ler('ficha-modelo-preenchido.pdf')
    expect(l.origem).toBe('modelo')
    expect(l.fonte.treinos).toHaveLength(3)
    expect(l.fonte.treinos.flatMap((t) => t.exercicios)).toHaveLength(15)
    expect(l.fonte.treinos.map((t) => t.dias)).toEqual([
      [1, 4],
      [2, 5],
      [3, 6],
    ])
    expect(comparavel(l)).toEqual(esperadoExemplo)
    expect(l.fonte.inicio).toBe('2026-12-01')
  })

  it('ficha-modelo-achatado.pdf: o mesmo resultado do preenchido', async () => {
    const l = await ler('ficha-modelo-achatado.pdf')
    expect(l.origem).toBe('modelo')
    expect(comparavel(l)).toEqual(esperadoExemplo)
    expect(l.fonte.nome).toBe(FICHA_EXEMPLO.nome)
    expect(l.fonte.inicio).toBe('2026-12-01')
  })

  it('ficha-sintaxe.pdf: 2 treinos, 3 exercícios e a observação', async () => {
    const l = await ler('ficha-sintaxe.pdf')
    expect(l.origem).toBe('sintaxe')
    expect(l.fonte.nome).toBe('Hipertrofia dezembro')
    expect(l.fonte.treinos).toHaveLength(2)
    expect(l.fonte.treinos.flatMap((t) => t.exercicios)).toHaveLength(3)
    expect(l.fonte.treinos[0].exercicios[0].observacao).toBe('descer controlando')
    expect(l.fonte.treinos.map((t) => t.dias)).toEqual([
      [1, 4],
      [2, 5],
    ])
  })

  it('ficha-livre.pdf: o esperado da 6.7', async () => {
    const l = await ler('ficha-livre.pdf')
    expect(l.origem).toBe('livre')
    expect(comparavel(l)).toEqual([
      {
        nome: 'Peito e tríceps',
        dias: [1, 4],
        exercicios: [
          ['Supino reto', 4, 10, 10, null, null, null, null],
          ['Supino inclinado halteres', 3, 12, 12, null, null, 20, null],
          ['Crucifixo máquina', 3, 12, 15, null, null, null, null],
          ['Tríceps corda', 4, 12, 12, null, 60, null, null],
        ],
      },
      {
        nome: 'Costas',
        dias: [],
        exercicios: [
          ['Puxada frente', 4, 10, 10, null, null, null, null],
          ['Remada baixa', 4, 8, 10, null, null, null, null],
        ],
      },
    ])
    expect(l.naoReconhecidas).toEqual(['Observação: beber água'])
  })

  it('ficha-escaneada.pdf: erro de PDF que é imagem', async () => {
    const erro = await ler('ficha-escaneada.pdf').catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroImportacao)
    expect((erro as ErroImportacao).codigo).toBe('imagem')
    expect((erro as ErroImportacao).message).toBe(MENSAGENS.imagem)
  })
})
