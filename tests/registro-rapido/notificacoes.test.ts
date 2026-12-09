import { beforeEach, describe, expect, it, vi } from 'vitest'
import { garantirNotificacoes } from '@/app/useRegistroRapido'
import { useRegistroRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

const plugin = vi.hoisted(() => ({
  estado: vi.fn(async () => ({ notificacoes: false, ligado: false })),
  pedirNotificacoes: vi.fn(async () => ({ notificacoes: true })),
}))

vi.mock('@/nativo/registroRapido', () => ({
  registroRapido: () => plugin,
  registroRapidoDisponivel: () => true,
  simulandoRegistroRapido: () => false,
}))

beforeEach(() => {
  vi.clearAllMocks()
  useRegistroRapido.setState({ notificacoes: false })
})

describe('garantirNotificacoes', () => {
  it('com o cartão já ativado pede a permissão ao abrir o app', async () => {
    useUi.setState({ rapidoLigado: true })
    await garantirNotificacoes()
    expect(plugin.pedirNotificacoes).toHaveBeenCalled()
    expect(useRegistroRapido.getState().notificacoes).toBe(true)
  })

  it('com o cartão desligado só lê o estado, sem pedir nada', async () => {
    useUi.setState({ rapidoLigado: false })
    await garantirNotificacoes()
    expect(plugin.pedirNotificacoes).not.toHaveBeenCalled()
    expect(plugin.estado).toHaveBeenCalled()
  })
})
