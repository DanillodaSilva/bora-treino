import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AvisoTemporada } from '@/components/loja/AvisoTemporada'
import { db } from '@/db/banco'
import { carregarDemonstracao } from '@/db/demonstracao'
import { definirRelogio } from '@/dominio/datas'
import Loja from '@/pages/Loja'
import { useUi } from '@/store/ui'

vi.mock('@/nativo/vibrar', () => ({
  vibrar: { serie: vi.fn(), sucesso: vi.fn(), fimDescanso: vi.fn() },
}))

vi.mock('@/components/capi/Capi', () => ({ Capi: () => <span /> }))

const perfil = async () => (await db.perfil.get('perfil'))!

async function treinarEm(dias: string[]) {
  const modelo = (await db.sessoes.toArray()).find((s) => s.status === 'concluida')!
  await db.sessoes.bulkPut(
    dias.map((data) => ({ ...modelo, id: `extra-${data}`, data, inicio: `${data}T09:00:00` })),
  )
}

async function abrirLoja() {
  render(
    <MemoryRouter initialEntries={['/loja']}>
      <Routes>
        <Route path="/loja" element={<Loja />} />
        <Route path="/medalhas" element={<p>Tela de medalhas</p>} />
      </Routes>
    </MemoryRouter>,
  )
  await waitFor(() => expect(screen.queryByText('Loja')).not.toBeNull())
  await waitFor(() => expect(screen.queryByText('0 moedas')).toBeNull())
}

beforeEach(async () => {
  definirRelogio('2026-12-12T09:30:00')
  await carregarDemonstracao('treino')
})

describe('temporada na loja', () => {
  it('na janela, mostra os 2 itens com os dias treinados e o preço', async () => {
    await treinarEm(['2026-12-08', '2026-12-09', '2026-12-10'])
    await abrirLoja()
    const secao = await screen.findByRole('region', { name: 'Natal · até 6 de janeiro' })
    expect(
      within(secao).getByRole('button', { name: /^Gorro de Natal.*3 de 8 dias$/ }),
    ).toBeVisible()
    expect(within(secao).getByRole('button', { name: /^Cachecol.*150 moedas$/ })).toBeVisible()
    expect(screen.queryByText(/^Próxima temporada/)).toBeNull()
  })

  it('com os 8 dias feitos, pega o item e ele já fica em uso', async () => {
    const user = userEvent.setup()
    await treinarEm(
      Array.from({ length: 8 }, (_, i) => `2026-12-${String(8 + i).padStart(2, '0')}`),
    )
    definirRelogio('2026-12-16T09:30:00')
    await abrirLoja()
    await user.click(await screen.findByRole('button', { name: /^Gorro de Natal.*Pegar$/ }))
    await user.click(screen.getByRole('button', { name: 'Pegar' }))
    await waitFor(async () => expect((await perfil()).compras).toContain('gorro-noel'))
    expect((await perfil()).visual?.cabeca).toBe('gorro-noel')
  })

  it('fora da janela, anuncia a próxima e guarda o que já é meu', async () => {
    definirRelogio('2027-01-10T09:30:00')
    await db.perfil.update('perfil', { compras: ['cachecol'] })
    await abrirLoja()
    expect(
      await screen.findByRole('heading', {
        name: 'Próxima temporada: Carnaval, a partir de 29 de janeiro',
      }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: /^Cachecol.*Comprado$/ })).toBeVisible()
    await waitFor(() => expect(screen.queryByText('Gorro de Natal')).toBeNull())
  })

  it('item ganho e não pego continua disponível depois da janela', async () => {
    await treinarEm(['2026-10-17', '2026-10-18', '2026-10-19', '2026-10-20'])
    definirRelogio('2027-03-10T09:30:00')
    await abrirLoja()
    const secao = await screen.findByRole('region', { name: 'Você ganhou treinando' })
    expect(within(secao).getByRole('button', { name: /^Chapéu de bruxa.*Pegar$/ })).toBeVisible()
  })
})

describe('cenários na loja', () => {
  it('mostra a prévia, compra, usa e volta para sem cenário', async () => {
    const user = userEvent.setup()
    await treinarEm(Array.from({ length: 12 }, (_, i) => `2026-09-${10 + i}`))
    await abrirLoja()
    await user.click(await screen.findByRole('button', { name: /^Parque, cenário/ }))
    const folha = await screen.findByRole('dialog', { name: 'Parque' })
    expect((await perfil()).compras ?? []).not.toContain('cenario-parque')
    await user.click(within(folha).getByRole('button', { name: 'Comprar por 120' }))
    await waitFor(async () => expect((await perfil()).visual?.cenario).toBe('cenario-parque'))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await user.click(await screen.findByRole('button', { name: 'Sem cenário' }))
    await waitFor(async () => expect((await perfil()).visual?.cenario).toBeUndefined())
    expect((await perfil()).compras).toContain('cenario-parque')
  })

  it('o Estádio leva para a medalha enquanto ela não vem', async () => {
    const user = userEvent.setup()
    await abrirLoja()
    await user.click(
      await screen.findByRole('button', { name: 'Estádio, cenário, Conquiste: Meio ano firme' }),
    )
    const folha = await screen.findByRole('dialog', { name: 'Estádio' })
    await user.click(within(folha).getByRole('button', { name: 'Ver medalha' }))
    expect(await screen.findByText('Tela de medalhas')).toBeVisible()
  })
})

describe('aviso da temporada em Hoje', () => {
  const aviso = (hoje: string) => (
    <MemoryRouter>
      <AvisoTemporada hoje={hoje} />
    </MemoryRouter>
  )
  const texto = 'A temporada de Natal chegou à loja'

  beforeEach(() => act(() => useUi.setState({ avisoTemporada: null })))

  it('aparece só no primeiro dia de cada edição', () => {
    const { rerender } = render(aviso('2026-12-07'))
    expect(screen.queryByText(texto)).toBeNull()
    rerender(aviso('2026-12-10'))
    expect(screen.getByText(texto)).toBeVisible()
    rerender(aviso('2026-12-11'))
    expect(screen.queryByText(texto)).toBeNull()
    rerender(aviso('2027-12-08'))
    expect(screen.getByText(texto)).toBeVisible()
  })

  it('some ao dispensar e não volta no mesmo dia', async () => {
    const user = userEvent.setup()
    const { unmount } = render(aviso('2026-12-10'))
    await user.click(screen.getByRole('button', { name: 'Dispensar aviso da temporada' }))
    expect(screen.queryByText(texto)).toBeNull()
    unmount()
    render(aviso('2026-12-10'))
    expect(screen.queryByText(texto)).toBeNull()
  })
})
