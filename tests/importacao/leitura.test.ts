// @vitest-environment node
import { describe, expect, it, vi } from 'vitest'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { ErroImportacao } from '@/importacao/extrairTexto'
import { lerPdf } from '@/importacao/lerPdf'
import { gerarModelo } from '@/importacao/modeloPdf'
import type { FichaFonte, Leitura } from '@/importacao/tipos'
import { achatar, pdfDeTexto, pdfjsNode } from './pdfs'

vi.setConfig({ testTimeout: 30000 })

const TEXTO_SINTAXE = [
  'FICHA: Hipertrofia dezembro',
  'INÍCIO: 01/12/2026',
  'TREINO A: Peito, ombros e tríceps',
  'DIAS: SEG, QUI',
  '1. Supino reto com barra | 4 | 8-10 | 90 | 40 | descer controlando',
  '2. Supino inclinado com halteres | 3 | 10-12 | 90 | 16',
  'TREINO B: Costas e bíceps',
  'DIAS: TER, SEX',
  '1. Puxada frontal | 4 | 8-10 | 90 | 45',
]

function semConfianca(l: Leitura) {
  return l.fonte.treinos.map((t) => ({
    ...t,
    exercicios: t.exercicios.map((original) => {
      const e = { ...original }
      delete e.confianca
      return { ...e, repsTexto: e.repsTexto ?? null, observacao: e.observacao ?? null }
    }),
  }))
}

function esperadoDoExemplo(f: FichaFonte) {
  return f.treinos.map((t) => ({
    ...t,
    exercicios: t.exercicios.map((e) => ({
      ...e,
      repsTexto: e.repsTexto ?? null,
      observacao: e.observacao ?? null,
    })),
  }))
}

describe('caminho A: formulário do modelo', () => {
  it('lê o exemplo preenchido igual à 6.6, campo a campo', async () => {
    const bytes = await gerarModelo({ ...FICHA_EXEMPLO, inicio: '2026-12-01' })
    const l = await lerPdf(bytes, pdfjsNode)
    expect(l.origem).toBe('modelo')
    expect(l.fonte.nome).toBe('Ficha de exemplo')
    expect(l.fonte.inicio).toBe('2026-12-01')
    expect(l.fonte.treinos).toHaveLength(3)
    expect(l.fonte.treinos.flatMap((t) => t.exercicios)).toHaveLength(15)
    expect(semConfianca(l)).toEqual(esperadoDoExemplo(FICHA_EXEMPLO))
    expect(l.avisos).toEqual([])
  })

  it('ida e volta: modelo com um treino preenchido', async () => {
    const um: FichaFonte = {
      nome: 'Só pernas',
      treinos: [
        {
          letra: 'A',
          nome: 'Pernas',
          dias: [2, 6],
          exercicios: [
            {
              nome: 'Agachamento livre',
              series: 4,
              repsMin: null,
              repsMax: null,
              repsTexto: 'até a falha',
              descansoSeg: 120,
              cargaKg: 62.5,
              observacao: 'descer controlando',
            },
          ],
        },
      ],
    }
    const l = await lerPdf(await gerarModelo(um), pdfjsNode)
    expect(semConfianca(l)).toEqual(esperadoDoExemplo(um))
  })
})

describe('caminho B: modelo achatado', () => {
  it('chega no mesmo resultado do formulário', async () => {
    const bytes = await achatar(await gerarModelo({ ...FICHA_EXEMPLO, inicio: '2026-12-01' }))
    const l = await lerPdf(bytes, pdfjsNode)
    expect(l.origem).toBe('modelo')
    expect(l.fonte.nome).toBe('Ficha de exemplo')
    expect(l.fonte.inicio).toBe('2026-12-01')
    expect(semConfianca(l)).toEqual(esperadoDoExemplo(FICHA_EXEMPLO))
  })
})

describe('caminho C: sintaxe', () => {
  it('lê o texto da 6.3', async () => {
    const l = await lerPdf(await pdfDeTexto(TEXTO_SINTAXE), pdfjsNode)
    expect(l.origem).toBe('sintaxe')
    expect(l.fonte.nome).toBe('Hipertrofia dezembro')
    expect(l.fonte.inicio).toBe('2026-12-01')
    expect(l.fonte.treinos).toHaveLength(2)
    expect(l.fonte.treinos.flatMap((t) => t.exercicios)).toHaveLength(3)
    const [a, b] = l.fonte.treinos
    expect(a).toMatchObject({ nome: 'Peito, ombros e tríceps', dias: [1, 4] })
    expect(a.exercicios[0]).toMatchObject({
      nome: 'Supino reto com barra',
      series: 4,
      repsMin: 8,
      repsMax: 10,
      descansoSeg: 90,
      cargaKg: 40,
      observacao: 'descer controlando',
    })
    expect(b).toMatchObject({ nome: 'Costas e bíceps', dias: [2, 5] })
  })
})

describe('erros', () => {
  it('recusa arquivo que não é PDF', async () => {
    await expect(lerPdf(new TextEncoder().encode('oi'), pdfjsNode)).rejects.toMatchObject({
      codigo: 'invalido',
    })
  })
  it('recusa PDF sem texto', async () => {
    const { PDFDocument, rgb } = await import('pdf-lib')
    const doc = await PDFDocument.create()
    doc
      .addPage()
      .drawRectangle({ x: 10, y: 10, width: 200, height: 200, color: rgb(0.5, 0.5, 0.5) })
    const erro = await lerPdf(await doc.save(), pdfjsNode).catch((e: unknown) => e)
    expect(erro).toBeInstanceOf(ErroImportacao)
    expect((erro as ErroImportacao).message).toContain('imagem')
  })
})

const TEXTO_LIVRE = [
  'TREINO A - PEITO E TRÍCEPS',
  'Supino reto 4x10',
  'Supino inclinado halteres 3 x 12 - 20kg',
  'Crucifixo máquina 3x12-15',
  'Tríceps corda 4x12 descanso 60s',
  'Segunda e Quinta',
  'TREINO B – COSTAS',
  'Puxada frente 4x10',
  'Remada baixa 4 x 8 a 10',
  'Observação: beber água',
]

describe('caminho D: PDF livre', () => {
  it('lê o texto da 6.7 como esperado', async () => {
    const l = await lerPdf(await pdfDeTexto(TEXTO_LIVRE), pdfjsNode)
    expect(l.origem).toBe('livre')
    const [a, b] = l.fonte.treinos
    expect(l.fonte.treinos).toHaveLength(2)
    expect(a).toMatchObject({ nome: 'Peito e tríceps', dias: [1, 4] })
    expect(
      a.exercicios.map((e) => [e.nome, e.series, e.repsMin, e.repsMax, e.cargaKg, e.descansoSeg]),
    ).toEqual([
      ['Supino reto', 4, 10, 10, null, null],
      ['Supino inclinado halteres', 3, 12, 12, 20, null],
      ['Crucifixo máquina', 3, 12, 15, null, null],
      ['Tríceps corda', 4, 12, 12, null, 60],
    ])
    expect(a.exercicios.every((e) => e.confianca === 'alta')).toBe(true)
    expect(b).toMatchObject({ nome: 'Costas', dias: [] })
    expect(b.exercicios.map((e) => [e.nome, e.series, e.repsMin, e.repsMax])).toEqual([
      ['Puxada frente', 4, 10, 10],
      ['Remada baixa', 4, 8, 10],
    ])
    expect(l.naoReconhecidas).toEqual(['Observação: beber água'])
  })

  it('junta nome e linha de números com confiança média', async () => {
    const l = await lerPdf(await pdfDeTexto(['Leg press', '4 10 60', 'Abdominal 3 20']), pdfjsNode)
    const [t] = l.fonte.treinos
    expect(t.nome).toBe('Treino A')
    expect(t.exercicios).toMatchObject([
      { nome: 'Leg press', series: 4, repsMax: 10, descansoSeg: 60, confianca: 'media' },
      { nome: 'Abdominal', series: 3, repsMax: 20, confianca: 'media' },
    ])
  })

  it('dia da semana sozinho vira cabeçalho com aquele dia', async () => {
    const l = await lerPdf(
      await pdfDeTexto(['Segunda', 'Supino 4x10', 'Quarta-feira', 'Agachamento 4x8']),
      pdfjsNode,
    )
    expect(l.fonte.treinos.map((t) => t.dias)).toEqual([[1], [3]])
  })
})
