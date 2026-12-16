import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CartaoConta } from '@/components/shared/CartaoConta'
import { useConta, type Usuario } from '@/nuvem/conta'
import ExcluirConta from '@/pages/ExcluirConta'

const FOTOS = 'Suas fotos de evolução continuam neste celular, escondidas até você entrar de novo.'
const mocks = vi.hoisted(() => ({
  fotos: vi.fn(async (): Promise<unknown[]> => []),
  preparar: vi.fn(async (): Promise<unknown> => ({ pronto: true })),
  sair: vi.fn(async () => undefined),
}))
vi.mock('@/db/fotos', () => ({ fotosDaConta: mocks.fotos, apagarFotosDaConta: vi.fn() }))
vi.mock('@/nuvem/sair', () => ({ prepararSaida: mocks.preparar, sairDaConta: mocks.sair }))

const abrir = (tela = <CartaoConta />) => render(<MemoryRouter>{tela}</MemoryRouter>)
const tocarSair = () => userEvent.click(screen.getByRole('button', { name: 'Sair da conta' }))

beforeEach(() => {
  vi.clearAllMocks()
  useConta.setState({
    estado: 'dentro',
    usuario: {
      uid: 'ana',
      nome: 'Ana',
      email: 'ana@exemplo.com',
      foto: null,
      provedor: 'google',
    } satisfies Usuario,
  })
})

afterEach(() => {
  cleanup()
  useConta.setState({ estado: 'fora', usuario: null })
})

it('sem fotos e sem pendências, sai direto', async () => {
  abrir()
  await tocarSair()
  await waitFor(() => expect(mocks.sair).toHaveBeenCalledOnce())
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

it('com fotos, avisa que elas ficam escondidas antes de sair', async () => {
  mocks.fotos.mockResolvedValueOnce([{}])
  abrir()
  await tocarSair()
  expect(await screen.findByText(FOTOS)).toBeVisible()
  expect(mocks.fotos).toHaveBeenCalledWith('ana')
  expect(mocks.sair).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
  await waitFor(() => expect(mocks.sair).toHaveBeenCalledOnce())
})

it('com pendências e fotos, mostra os dois avisos', async () => {
  mocks.fotos.mockResolvedValueOnce([{}])
  mocks.preparar.mockResolvedValueOnce({ pronto: false, pendentes: 2 })
  abrir()
  await tocarSair()
  expect(await screen.findByText(/^2 alterações ainda não foram/)).toBeVisible()
  expect(screen.getByText(FOTOS)).toBeVisible()
  expect(screen.getByRole('button', { name: 'Sair mesmo assim' })).toBeVisible()
})

it('excluir a conta diz que as fotos também somem', () => {
  abrir(<ExcluirConta />)
  expect(
    screen.getByText(
      /Suas fotos de evolução serão apagadas deste celular\. Não dá para desfazer\./,
    ),
  ).toBeVisible()
})
