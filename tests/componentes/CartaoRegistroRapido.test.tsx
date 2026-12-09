import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { CartaoRegistroRapido } from '@/components/shared/CartaoRegistroRapido'
import { useUi } from '@/store/ui'

const plugin = vi.hoisted(() => ({
  publicar: vi.fn(async () => undefined),
  lerPendentes: vi.fn(async () => ({ pendentes: [] })),
  confirmar: vi.fn(async () => undefined),
  definirLigado: vi.fn(async () => undefined),
  estado: vi.fn(async () => ({ ligado: false })),
  abrirTeclaLateral: vi.fn(async () => ({
    tela: 'teclaLateral' as 'teclaLateral' | 'configuracoes',
  })),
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
})

describe('CartaoRegistroRapido', () => {
  it('desligado mostra só o switch e nenhum pedido de permissão', () => {
    render(<CartaoRegistroRapido />)
    expect(screen.getByRole('switch', { name: 'Ativar' })).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Configurar o botão de ligar' }),
    ).not.toBeInTheDocument()
  })

  it('ao ativar mostra o passo e abre a tecla lateral do celular', async () => {
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('switch', { name: 'Ativar' }))
    expect(plugin.definirLigado).toHaveBeenCalledWith({ ligado: true })
    expect(useUi.getState().rapidoLigado).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Configurar o botão de ligar' }))
    expect(plugin.abrirTeclaLateral).toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('se o celular não tem a tela da tecla lateral, abre o guia', async () => {
    plugin.abrirTeclaLateral.mockResolvedValue({ tela: 'configuracoes' })
    useUi.setState({ rapidoLigado: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('button', { name: 'Configurar o botão de ligar' }))
    expect(
      await screen.findByRole('dialog', { name: 'Não achou a tecla lateral?' }),
    ).toBeInTheDocument()
  })

  it('troca o modo e testa o popup', async () => {
    useUi.setState({ rapidoLigado: true })
    render(<CartaoRegistroRapido />)
    await userEvent.click(screen.getByRole('radio', { name: 'O dia todo em dia de treino' }))
    expect(useUi.getState().rapidoModo).toBe('diaTodo')
    await userEvent.click(screen.getByRole('button', { name: 'Testar o popup' }))
    expect(plugin.testarPopup).toHaveBeenCalled()
  })
})
