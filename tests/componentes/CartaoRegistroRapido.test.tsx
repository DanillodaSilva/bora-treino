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
  estado: vi.fn(async () => ({ servicoAtivo: false, ligado: false })),
  abrirAcessibilidade: vi.fn(async () => undefined),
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
  useRegistroRapido.setState({ servicoAtivo: false })
})

describe('CartaoRegistroRapido', () => {
  it('o switch chama definirLigado e, com o serviço inativo, abre o guia', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    expect(plugin.definirLigado).toHaveBeenCalledWith({ ligado: true })
    expect(useUi.getState().rapidoLigado).toBe(true)
    expect(
      await screen.findByRole('dialog', { name: 'Como ativar o registro rápido' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Abrir acessibilidade' }))
    expect(plugin.abrirAcessibilidade).toHaveBeenCalled()
  })

  it('com o serviço ativo não abre o guia e mostra o status ligado', async () => {
    plugin.estado.mockResolvedValue({ servicoAtivo: true, ligado: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('ligado'))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('troca o modo e testa o popup', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('radio', { name: 'O dia todo em dia de treino' }))
    expect(useUi.getState().rapidoModo).toBe('diaTodo')
    await userEvent.click(screen.getByRole('button', { name: 'Testar agora' }))
    expect(plugin.testarPopup).toHaveBeenCalled()
  })
})
