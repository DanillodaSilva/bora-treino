import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { Leitura } from '@/importacao/tipos'
import { Revisao } from '@/pages/RevisaoImportacao'

const livre: Leitura = {
  origem: 'livre',
  fonte: {
    nome: 'Ficha importada',
    treinos: [
      {
        nome: 'Peito',
        dias: [1],
        exercicios: [
          {
            nome: 'Supino reto',
            series: 4,
            repsMin: 10,
            repsMax: 10,
            descansoSeg: null,
            cargaKg: null,
            confianca: 'alta',
          },
          {
            nome: 'Leg press',
            series: 4,
            repsMin: 10,
            repsMax: 10,
            descansoSeg: 60,
            cargaKg: null,
            confianca: 'media',
          },
        ],
      },
    ],
  },
  naoReconhecidas: ['Observação: beber água'],
  avisos: ['Remada: séries "15" fora de 1–10, descartado'],
}

const vazia: Leitura = {
  origem: 'livre',
  fonte: { nome: 'Ficha importada', treinos: [] },
  naoReconhecidas: [],
  avisos: [],
}

function renderizar(leitura: Leitura) {
  render(
    <MemoryRouter>
      <Revisao leitura={leitura} temFichaAtiva={false} />
    </MemoryRouter>,
  )
}

describe('RevisaoImportacao', () => {
  it('deixa "Salvar ficha" desabilitado sem exercícios', () => {
    renderizar(vazia)
    expect(screen.getByRole('button', { name: 'Salvar ficha' })).toBeDisabled()
  })

  it('mostra a origem, a confiança e os avisos do PDF livre', () => {
    renderizar(livre)
    expect(screen.getByText('Leitura aproximada — confira tudo')).toBeInTheDocument()
    expect(screen.getByText('Confiança alta')).toBeInTheDocument()
    expect(screen.getByText('Confiança média')).toBeInTheDocument()
    expect(screen.getByText(/séries "15" fora de 1–10/)).toBeInTheDocument()
    expect(screen.getByText('Sem treino: ter, qua, qui, sex, sáb e dom')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar ficha' })).toBeEnabled()
  })

  it('transforma uma linha não reconhecida em exercício', async () => {
    renderizar(livre)
    await userEvent.click(screen.getByText(/Linhas não reconhecidas \(1\)/))
    await userEvent.click(screen.getByRole('button', { name: /Virar exercício/ }))
    expect(screen.queryByText(/Linhas não reconhecidas/)).not.toBeInTheDocument()
    expect(screen.getByText('Observação: beber água', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Confiança baixa')).toBeInTheDocument()
  })
})
