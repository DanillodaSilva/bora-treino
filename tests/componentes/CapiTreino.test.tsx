import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CapiTreino, REPETICOES } from '@/components/capi/treino/CapiTreino'
import { FolhaComoFazer } from '@/components/capi/treino/FolhaComoFazer'
import { guiaDoExercicio } from '@/components/capi/treino/guias'

const mov = vi.hoisted(() => ({ reduzido: false, animate: vi.fn() }))
vi.mock('motion/react', async (original) => ({
  ...(await original<typeof import('motion/react')>()),
  useReducedMotion: () => mov.reduzido,
  animate: mov.animate,
}))

const agachamento = guiaDoExercicio('Agachamento livre')!
const prancha = guiaDoExercicio('Prancha')!

describe('CapiTreino', () => {
  beforeEach(() => {
    mov.reduzido = false
    mov.animate.mockReset()
    mov.animate.mockReturnValue({ play: vi.fn(), pause: vi.fn(), stop: vi.fn() })
  })

  it('para depois de 3 repetições e toca de novo só quando pedem', async () => {
    render(<CapiTreino guia={agachamento} />)
    expect(REPETICOES).toBe(3)
    expect(mov.animate).toHaveBeenCalledTimes(1)
    const opcoes = mov.animate.mock.calls[0][2]
    expect(opcoes.repeat).toBe(2)
    expect(screen.queryByRole('button', { name: 'Ver de novo' })).toBeNull()
    act(() => opcoes.onComplete())
    await userEvent.click(screen.getByRole('button', { name: 'Ver de novo' }))
    expect(mov.animate).toHaveBeenCalledTimes(2)
  })

  it('dá para pausar e continuar', async () => {
    const controle = { play: vi.fn(), pause: vi.fn(), stop: vi.fn() }
    mov.animate.mockReturnValue(controle)
    render(<CapiTreino guia={agachamento} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pausar' }))
    expect(controle.pause).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))
    expect(controle.play).toHaveBeenCalledTimes(2)
    expect(mov.animate).toHaveBeenCalledTimes(1)
  })

  it('na prancha, só respira por 6 segundos', () => {
    render(<CapiTreino guia={prancha} />)
    const { duration, repeat } = mov.animate.mock.calls[0][2]
    expect(duration * (repeat + 1)).toBe(6)
  })

  it('com movimento reduzido, mostra as duas poses paradas', () => {
    mov.reduzido = true
    const { unmount } = render(<CapiTreino guia={agachamento} />)
    expect(screen.getByText('Começo')).toBeInTheDocument()
    expect(screen.getByText('Fim')).toBeInTheDocument()
    unmount()
    render(<CapiTreino guia={prancha} />)
    expect(screen.getByRole('img', { name: 'Capi mostrando Prancha' })).toBeInTheDocument()
    expect(screen.queryByText('Fim')).toBeNull()
    expect(mov.animate).not.toHaveBeenCalled()
  })

  it('a folha mostra músculos, dicas, erro e o aviso do professor', () => {
    render(<FolhaComoFazer nome="supino reto" aoFechar={vi.fn()} />)
    expect(screen.getByRole('dialog', { name: 'Supino reto com barra' })).toBeInTheDocument()
    expect(screen.getByText('Trabalha: Peito · também tríceps e ombros')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Bater a barra no peito para subir.')).toBeInTheDocument()
    expect(screen.getByText(/^Guia rápido\. Peça para um professor/)).toBeInTheDocument()
  })
})
