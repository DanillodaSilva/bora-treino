import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { apagarFotosDaConta, guardarFoto } from '@/db/fotos'
import { definirRelogio } from '@/dominio/datas'
import { SemPermissao } from '@/nativo/camera'
import type { FotoPronta } from '@/nativo/fotos'
import { useConta, type Usuario } from '@/nuvem/conta'
import CompararFotos from '@/pages/CompararFotos'
import Fotos from '@/pages/Fotos'
import { useUi } from '@/store/ui'
import type { Pose } from '@/tipos'

const pronta: FotoPronta = {
  grande: new Uint8Array([0xff, 0xd8, 1]),
  mini: new Uint8Array([0xff, 0xd8, 2]),
  largura: 1200,
  altura: 1600,
}
const mocks = vi.hoisted(() => ({ pegar: vi.fn(), soltar: vi.fn(async () => undefined) }))
vi.mock('@/nativo/camera', async (original) => ({
  ...(await original<object>()),
  pegarFoto: mocks.pegar,
}))
vi.mock('@/nativo/fotos', async (original) => ({
  ...(await original<object>()),
  prepararFoto: async () => pronta,
}))

const guardar = (data: string, pose: Pose) => guardarFoto(pronta, { conta: 'ana', data, pose })

function abrir(caminho = '/corpo/fotos') {
  const router = createMemoryRouter(
    [
      { path: '/corpo/fotos', element: <Fotos /> },
      { path: '/corpo/fotos/comparar', element: <CompararFotos /> },
    ],
    { initialEntries: [caminho] },
  )
  render(<RouterProvider router={router} />)
  return router
}

beforeEach(async () => {
  URL.createObjectURL = () => 'blob:previa'
  URL.revokeObjectURL = () => undefined
  definirRelogio('2027-03-03T10:00')
  useConta.setState({ estado: 'dentro', usuario: { uid: 'ana' } as Usuario })
  useUi.setState({ avisoFotosVisto: true, ultimaPose: 'lado' })
  await apagarTudo()
  await apagarFotosDaConta('ana')
  mocks.pegar.mockReset().mockResolvedValue({ url: 'blob:original', soltar: mocks.soltar })
  mocks.soltar.mockClear()
})

afterEach(() => {
  cleanup()
  definirRelogio(null)
  useConta.setState({ estado: 'fora', usuario: null })
})

it('guarda a foto tirada, com a última pose usada, e apaga o arquivo da câmera', async () => {
  useUi.setState({ avisoFotosVisto: false })
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: 'Adicionar foto' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Entendi' }))
  await userEvent.click(screen.getByRole('button', { name: 'Tirar foto' }))
  expect(await screen.findByRole('radio', { name: 'Lado', checked: true })).toBeVisible()
  expect(mocks.pegar).toHaveBeenCalledWith('camera')
  expect(mocks.soltar).toHaveBeenCalledOnce()
  expect(await db.fotos.count()).toBe(0)
  await userEvent.click(screen.getByRole('radio', { name: 'Costas' }))
  const data = screen.getByLabelText('Data da foto')
  fireEvent.change(data, { target: { value: '2016-01-01' } })
  expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled()
  fireEvent.change(data, { target: { value: '2027-02-20' } })
  await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  await waitFor(async () =>
    expect(await db.fotos.toArray()).toMatchObject([
      { conta: 'ana', pose: 'costas', data: '2027-02-20' },
    ]),
  )
  expect(useUi.getState().ultimaPose).toBe('costas')
  expect(
    await screen.findByRole('button', { name: 'Costas, 20 de fevereiro de 2027' }),
  ).toBeVisible()
})

it('sem permissão, explica e oferece a galeria', async () => {
  mocks.pegar.mockRejectedValueOnce(new SemPermissao())
  abrir()
  await userEvent.click(await screen.findByRole('button', { name: 'Adicionar foto' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Tirar foto' }))
  expect(await screen.findByText('O Bora precisa da câmera para tirar a foto.')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Abrir configurações' })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Escolher da galeria' }))
  expect(mocks.pegar).toHaveBeenLastCalledWith('galeria')
  expect(await screen.findByRole('button', { name: 'Guardar' })).toBeVisible()
})

it('filtra por pose, mostra o peso e só apaga depois de confirmar', async () => {
  await guardar('2027-02-03', 'frente')
  await guardar('2027-02-03', 'lado')
  await db.pesagens.add({
    id: 'p',
    data: '2027-02-05',
    pesoKg: 79.4,
    cinturaCm: null,
    nota: null,
  })
  abrir()
  expect(await screen.findByRole('heading', { name: 'Fevereiro de 2027' })).toBeVisible()
  await userEvent.click(screen.getByRole('radio', { name: 'Frente' }))
  expect(screen.queryByRole('button', { name: /^Lado,/ })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Frente, 3 de fevereiro de 2027' }))
  const aberta = await screen.findByRole('dialog', { name: '3 de fevereiro de 2027' })
  expect(aberta).toHaveTextContent('Frente · 79,4 kg em 5/2')
  await userEvent.click(within(aberta).getByRole('button', { name: 'Apagar' }))
  expect(await db.fotos.count()).toBe(2)
  const confirmar = await screen.findByRole('dialog', { name: 'Apagar esta foto?' })
  expect(confirmar).toHaveTextContent('Não dá para desfazer.')
  await userEvent.click(within(confirmar).getByRole('button', { name: 'Apagar' }))
  await waitFor(async () => expect(await db.fotos.count()).toBe(1))
})

it('compara a mais antiga com a mais nova, troca um lado e desliza pelo teclado', async () => {
  await guardar('2026-11-05', 'frente')
  await guardar('2027-01-04', 'frente')
  await guardar('2027-03-03', 'frente')
  const router = abrir()
  await userEvent.click(await screen.findByRole('button', { name: 'Comparar' }))
  expect(router.state.location.pathname).toBe('/corpo/fotos/comparar')
  expect(await screen.findByText('118 dias entre elas')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Trocar a primeira foto' }))
  const folha = await screen.findByRole('dialog', { name: 'Trocar a primeira foto' })
  await userEvent.click(within(folha).getByRole('button', { name: 'Frente, 4 de janeiro de 2027' }))
  expect(await screen.findByText('58 dias entre elas')).toBeVisible()
  await userEvent.click(await screen.findByRole('radio', { name: 'Deslizar' }))
  const controle = screen.getByRole('slider', { name: 'Dividir as duas fotos' })
  expect(controle).toHaveAttribute('aria-valuetext', '50% da foto de 04/01/2027')
  fireEvent.change(controle, { target: { value: '80' } })
  expect(controle).toHaveAttribute('aria-valuetext', '80% da foto de 04/01/2027')
})

it('com uma foto por pose, não oferece comparar', async () => {
  await guardar('2027-02-03', 'frente')
  await guardar('2027-02-03', 'lado')
  abrir()
  await screen.findByRole('heading', { name: 'Fevereiro de 2027' })
  expect(screen.queryByRole('button', { name: 'Comparar' })).not.toBeInTheDocument()
})
