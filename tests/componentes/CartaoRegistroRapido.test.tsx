import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CartaoRegistroRapido } from '@/components/shared/CartaoRegistroRapido'
import { useRegistroRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

const plugin = vi.hoisted(() => ({
  publicar: vi.fn(async () => undefined),
  lerPendentes: vi.fn(async () => ({ pendentes: [] })),
  confirmar: vi.fn(async () => undefined),
  definirLigado: vi.fn(async () => undefined),
  estado: vi.fn(async () => ({ ligado: false, sobreposicao: false })),
  abrirSobreposicao: vi.fn(async () => undefined),
  abrirInfoApp: vi.fn(async () => undefined),
  testarPopup: vi.fn(async () => undefined),
  addListener: vi.fn(async () => ({ remove: async () => undefined })),
}))

vi.mock('@/nativo/registroRapido', () => ({
  registroRapido: () => plugin,
  registroRapidoDisponivel: () => true,
  simulandoRegistroRapido: () => false,
}))

beforeEach(() => {
  vi.clearAllMocks()
  useUi.setState({ rapidoLigado: false })
  useRegistroRapido.setState({ sobreposicao: false })
})

describe('CartaoRegistroRapido', () => {
  it('desligado mostra só o switch', () => {
    render(<CartaoRegistroRapido />)
    expect(screen.getByRole('switch', { name: 'Ativar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Permitir' })).not.toBeInTheDocument()
  })

  it('ao ativar sem a permissão pede a sobreposição', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    expect(plugin.definirLigado).toHaveBeenCalledWith({ ligado: true })
    expect(plugin.estado).toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Permitir' }))
    expect(plugin.abrirSobreposicao).toHaveBeenCalled()
  })

  it('com a permissão dada mostra que está pronto', async () => {
    plugin.estado.mockResolvedValue({ ligado: true, sobreposicao: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Pronto.'))
    expect(screen.queryByRole('button', { name: 'Permitir' })).not.toBeInTheDocument()
  })

  it('testa o popup', async () => {
    useUi.setState({ rapidoLigado: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('button', { name: 'Testar o popup' }))
    expect(plugin.testarPopup).toHaveBeenCalled()
  })
})
