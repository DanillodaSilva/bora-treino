import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FolhaPressa } from '@/components/hoje/FolhaPressa'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import type { ExercicioPlano } from '@/tipos'

function plano(nome: string, ordem: number, series = 4): ExercicioPlano {
  return {
    id: `ex-${ordem}`,
    treinoId: 't',
    ordem,
    nome,
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    series,
    repsMin: 8,
    repsMax: 12,
    repsTexto: null,
    descansoSeg: 90,
    cargaInicialKg: null,
    incrementoKg: 2.5,
    observacao: null,
  }
}

function abrir(exercicios: ExercicioPlano[]) {
  const aoComecar = vi.fn(() => Promise.resolve())
  render(
    <FolhaPressa
      aberta
      exercicios={exercicios}
      seriesDaSemana={{}}
      meta={{ min: 10, max: 20 }}
      aoFechar={vi.fn()}
      aoComecar={aoComecar}
    />,
  )
  return aoComecar
}

const PERNAS = [
  'Agachamento livre',
  'Leg press',
  'Cadeira extensora',
  'Mesa flexora',
  'Cadeira abdutora',
  'Panturrilha em pé',
]

describe('FolhaPressa', () => {
  it('começa em 30, mostra o que muda e o que fica de fora', async () => {
    const user = userEvent.setup()
    const aoComecar = abrir(PERNAS.map((n, i) => plano(n, i)))
    expect(screen.getByRole('radio', { name: '30 min' })).toBeChecked()
    expect(screen.getByText(/^Cerca de \d+ min\. A sua ficha não muda\.$/)).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: '20 min' }))
    expect(screen.getAllByText('fica de fora').length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Começar treino curto' }))
    await waitFor(() => expect(aoComecar).toHaveBeenCalledTimes(1))
    const [curto] = aoComecar.mock.calls[0] as unknown as [
      { minutos: number; series: Record<string, number> },
    ]
    expect(curto.minutos).toBe(20)
    expect(Object.keys(curto.series)).toHaveLength(6)
    expect(curto.series['ex-0']).toBeGreaterThan(0)
  })

  it('o tempo em que o treino já cabe fica desativado e começa em 20', () => {
    abrir([plano(PERNAS[0], 0), plano(PERNAS[1], 1), plano(PERNAS[2], 2)])
    expect(screen.getByRole('radio', { name: '30 min já cabe' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: '45 min já cabe' })).toBeDisabled()
    expect(screen.getByRole('radio', { name: '20 min' })).toBeChecked()
  })

  it('quando nem o mínimo cabe, avisa e deixa começar', async () => {
    const longo = { descansoSeg: 600 }
    abrir([
      { ...plano(PERNAS[0], 0), ...longo },
      { ...plano(PERNAS[1], 1), ...longo },
    ])
    await userEvent.click(screen.getByRole('radio', { name: '20 min' }))
    expect(screen.getByText(/^O mais curto que dá é cerca de 25 min\./)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Começar treino curto' })).toBeEnabled()
  })
})
