import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { carregarDemonstracao } from '@/db/demonstracao'
import { definirRelogio } from '@/dominio/datas'
import Relatorio from '@/pages/Relatorio'
import { useUi } from '@/store/ui'

const mocks = vi.hoisted(() => ({
  gerar: vi.fn(async () => new Uint8Array([1, 2, 3])),
  salvar: vi.fn(async () => 'compartilhado'),
}))
vi.mock('@/relatorio/pdf', () => ({ gerarPdf: mocks.gerar }))
vi.mock('@/relatorio/previa', () => ({
  desenharPaginas: async () => [{ url: 'blob:1', largura: 100, altura: 141 }],
  soltarPaginas: () => undefined,
}))
vi.mock('@/nativo/arquivos', () => ({ salvarECompartilhar: mocks.salvar }))

const abrir = () =>
  render(
    <MemoryRouter>
      <Relatorio />
    </MemoryRouter>,
  )

beforeEach(async () => {
  URL.revokeObjectURL = () => undefined
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(358)
  definirRelogio('2027-03-03T10:00')
  useUi.setState({
    relatorioTipo: 'semana',
    relatorioSecoes: { evolucao: true, musculos: true, faltas: true, peso: true },
  })
  await carregarDemonstracao('relatorio')
  vi.clearAllMocks()
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  definirRelogio(null)
})

it('abre na semana passada, mostra a prévia e manda com o nome certo', async () => {
  abrir()
  await waitFor(() => expect(screen.getByText('22 a 28 de fevereiro de 2027')).toBeVisible())
  const mandar = screen.getByRole('button', { name: 'Mandar' })
  expect(mandar).toBeDisabled()
  await waitFor(() => expect(screen.getByAltText('Página 1 de 1 do relatório')).toBeVisible())
  await waitFor(() => expect(mandar).toBeEnabled())
  await userEvent.click(mandar)
  expect(mocks.salvar).toHaveBeenCalledWith(
    'bora-relatorio-2027-02-22-a-2027-02-28.pdf',
    new Uint8Array([1, 2, 3]),
  )
})

it('semana sem treino avisa e desliga o botão', async () => {
  abrir()
  await waitFor(() => expect(screen.getByText('22 a 28 de fevereiro de 2027')).toBeVisible())
  await userEvent.click(screen.getByRole('button', { name: 'Próxima semana' }))
  expect(screen.getByText('Nenhum treino nesta semana.')).toBeVisible()
  expect(screen.getByText('até 3 de março')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Mandar' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Próxima semana' })).toBeDisabled()
})

it('guarda o tipo e as chaves, e refaz a prévia', async () => {
  abrir()
  await waitFor(() => expect(screen.getByRole('button', { name: 'Mandar' })).toBeEnabled())
  await userEvent.click(screen.getByRole('switch', { name: 'Evolução das cargas' }))
  await waitFor(() => expect(mocks.gerar).toHaveBeenCalledTimes(2))
  expect(mocks.gerar).toHaveBeenLastCalledWith(
    expect.anything(),
    expect.objectContaining({ evolucao: false, peso: true }),
  )
  await userEvent.click(screen.getByRole('radio', { name: 'Mês' }))
  expect(screen.getByText('1 a 28 de fevereiro de 2027')).toBeVisible()
  expect(JSON.parse(localStorage.getItem('bora-ui')!).state).toMatchObject({
    relatorioTipo: 'mes',
    relatorioSecoes: { evolucao: false },
  })
})
