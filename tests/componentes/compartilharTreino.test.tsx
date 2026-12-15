import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/banco'
import { carregarDemonstracao } from '@/db/demonstracao'
import { definirRelogio } from '@/dominio/datas'
import { compartilharImagem } from '@/nativo/arquivos'
import ResumoSessao from '@/pages/ResumoSessao'
import { useUi } from '@/store/ui'

vi.mock('@/nativo/arquivos', () => ({ compartilharImagem: vi.fn(async () => 'compartilhado') }))
vi.mock('@/app/capiPng', () => ({ capiEmPng: async () => '', cenarioEmPng: async () => '' }))
vi.mock('@/resumo/base', async (original) => ({
  ...(await original<typeof import('@/resumo/base')>()),
  carregarFonte: async () => undefined,
  novaImagem: () => ({
    canvas: {},
    ctx: new Proxy({}, { get: () => () => ({ width: 1 }), set: () => true }),
  }),
  paraPng: async () => new Blob(['png'], { type: 'image/png' }),
}))

async function abrirFolha() {
  const ultima = (await db.sessoes.orderBy('data').toArray()).findLast(
    (s) => s.tipo === 'completa',
  )!
  render(
    <MemoryRouter initialEntries={[`/sessao/${ultima.id}/resumo`]}>
      <Routes>
        <Route path="/sessao/:id/resumo" element={<ResumoSessao />} />
      </Routes>
    </MemoryRouter>,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Compartilhar' }))
  return screen.findByRole('dialog', { name: 'Compartilhar treino' })
}

beforeEach(async () => {
  vi.clearAllMocks()
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
  useUi.setState({
    partesDoTreino: { duracao: true, series: true, volume: true, recordes: true },
  })
  definirRelogio('2026-12-07T12:00:00')
  await carregarDemonstracao('feito')
})

describe('compartilhar o treino', () => {
  it('manda a imagem com o nome do dia e o texto do que está ligado', async () => {
    const folha = await abrirFolha()
    expect(
      await within(folha).findByRole('img', { name: 'Prévia da imagem do treino' }),
    ).toBeInTheDocument()
    expect(within(folha).getAllByRole('switch', { checked: true })).toHaveLength(4)

    await userEvent.click(within(folha).getByRole('switch', { name: 'Volume' }))
    expect(useUi.getState().partesDoTreino).toMatchObject({ volume: false, series: true })
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalledTimes(2))
    await userEvent.click(within(folha).getByRole('button', { name: 'Compartilhar' }))
    await waitFor(() => expect(compartilharImagem).toHaveBeenCalledOnce())
    const [nome, , texto] = vi.mocked(compartilharImagem).mock.calls[0]
    expect(nome).toBe('bora-treino-2026-12-07.png')
    expect(texto).toBe('Treino feito no Bora: 16 séries.')
  })
})
