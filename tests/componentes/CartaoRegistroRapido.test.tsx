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
  estado: vi.fn(async () => ({ notificacoes: false, ligado: false })),
  pedirNotificacoes: vi.fn(async () => ({ notificacoes: false })),
  testarCartao: vi.fn(async () => ({ notificacoes: false })),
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
  useUi.setState({ rapidoLigado: false, rapidoModo: 'andamento' })
  useRegistroRapido.setState({ notificacoes: false })
})

describe('CartaoRegistroRapido', () => {
  it('o switch pede as notificações e, se forem negadas, abre o guia', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    expect(plugin.definirLigado).toHaveBeenCalledWith({ ligado: true })
    expect(plugin.pedirNotificacoes).toHaveBeenCalled()
    expect(useUi.getState().rapidoLigado).toBe(true)
    expect(await screen.findByRole('dialog', { name: 'Como ativar o cartão' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir configurações do app' }))
    expect(plugin.abrirInfoApp).toHaveBeenCalled()
  })

  it('com as notificações permitidas não abre o guia e mostra o status', async () => {
    plugin.estado.mockResolvedValue({ notificacoes: true, ligado: true })
    plugin.pedirNotificacoes.mockResolvedValue({ notificacoes: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('permitidas'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('troca o modo', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('radio', { name: 'O dia todo em dia de treino' }))
    expect(useUi.getState().rapidoModo).toBe('diaTodo')
  })

  it('o cartão de teste com as notificações bloqueadas abre o guia', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar cartão de teste' }))
    expect(plugin.testarCartao).toHaveBeenCalled()
    expect(await screen.findByRole('dialog', { name: 'Como ativar o cartão' })).toBeInTheDocument()
  })

  it('o cartão de teste com as notificações permitidas não abre o guia', async () => {
    plugin.testarCartao.mockResolvedValue({ notificacoes: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar cartão de teste' }))
    await waitFor(() => expect(useRegistroRapido.getState().notificacoes).toBe(true))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})
