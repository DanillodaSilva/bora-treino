import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DicaVolume } from '@/components/shared/DicaVolume'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { useUi } from '@/store/ui'
import type { Serie } from '@/tipos'

const serie: Serie = {
  id: 's1',
  sessaoId: 'sessao',
  exercicioId: null,
  nomeExercicio: 'Supino reto com barra',
  chave: 'supino reto com barra',
  grupo: 'peito',
  ordemExercicio: 0,
  ordem: 0,
  cargaKg: 60,
  reps: 10,
  feita: true,
  feitaEm: '2026-12-07T21:41:12.000Z',
}

beforeEach(() => {
  useUi.setState({ rapidoLigado: true, dicaVolumeVista: false })
})

describe('DicaVolume', () => {
  it('aparece com o recurso ligado e some de vez ao tocar em Entendi', async () => {
    render(<DicaVolume />)
    expect(screen.getByText(/Celular no bolso\?/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Entendi' }))
    expect(useUi.getState().dicaVolumeVista).toBe(true)
    await waitFor(() => expect(screen.queryByText(/Celular no bolso\?/)).not.toBeInTheDocument())
  })

  it('não aparece com o recurso desligado', () => {
    useUi.setState({ rapidoLigado: false })
    render(<DicaVolume />)
    expect(screen.queryByText(/Celular no bolso\?/)).not.toBeInTheDocument()
  })
})

describe('selo "pelo cartão"', () => {
  it('mostra o selo só quando a série veio do popup', () => {
    const props = {
      serie,
      numero: 1,
      incrementoKg: 2.5,
      aberta: false,
      aoAlternar: vi.fn(),
      aoMudar: vi.fn(),
      aoApagar: vi.fn(),
    }
    const { rerender } = render(<LinhaSerie {...props} peloVolume />)
    expect(screen.getByText('pelo cartão')).toBeInTheDocument()
    rerender(<LinhaSerie {...props} peloVolume={false} />)
    return waitFor(() => expect(screen.queryByText('pelo cartão')).not.toBeInTheDocument())
  })
})
