import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { atualizarAmigos } from '@/app/useAmigos'
import { JuntosHoje } from '@/components/amigos/JuntosHoje'
import { db } from '@/db/banco'
import { carregarDemonstracao } from '@/db/demonstracao'
import { definirRelogio } from '@/dominio/datas'
import { simularAmigos } from '@/nuvem/amigos'
import { AmigosFalsos, type CenarioAmigos } from '@/nuvem/amigosFalsos'
import { useConta } from '@/nuvem/conta'
import PaginaAmigo from '@/pages/Amigo'
import Amigos from '@/pages/Amigos'
import Loja from '@/pages/Loja'

vi.mock('@/nativo/vibrar', () => ({
  vibrar: { serie: vi.fn(), sucesso: vi.fn(), fimDescanso: vi.fn() },
}))
vi.mock('@/components/capi/Capi', () => ({ Capi: () => <span /> }))

let nuvem: AmigosFalsos

async function abrir(rota: string, cenario: CenarioAmigos = 'juntos') {
  nuvem = new AmigosFalsos(cenario)
  simularAmigos(nuvem)
  await atualizarAmigos()
  render(
    <MemoryRouter initialEntries={[rota]}>
      <Toaster />
      <Routes>
        <Route path="/" element={<JuntosHoje />} />
        <Route path="/amigos" element={<Amigos />} />
        <Route path="/amigos/:uid" element={<PaginaAmigo />} />
        <Route path="/loja" element={<Loja />} />
      </Routes>
    </MemoryRouter>,
  )
}

const secao = (name: string) => screen.findByRole('region', { name })

beforeEach(async () => {
  definirRelogio('2026-12-09T10:00:00')
  await carregarDemonstracao('juntos')
  useConta.setState({ estado: 'dentro', usuario: { uid: 'conta-1' } } as never)
})

afterEach(() => {
  simularAmigos(null)
  useConta.setState({ estado: 'fora', usuario: null } as never)
})

describe('desafio', () => {
  it('manda por 3 semanas, mostrando a meta de cada um antes', async () => {
    const user = userEvent.setup()
    await abrir('/amigos/a1', 'lista')
    await user.click(await screen.findByRole('button', { name: 'Desafiar' }))
    const folha = await screen.findByRole('dialog', { name: 'Desafiar Juliana' })
    expect(within(folha).getByText('Começa na segunda, 14 de dezembro')).toBeVisible()
    expect(within(folha).getByText(/Cada um cumpre a própria meta/)).toBeVisible()
    expect(within(folha).getByText('Juliana só vê quando abrir o Bora.')).toBeVisible()
    await user.click(within(folha).getByRole('radio', { name: '3' }))
    await user.click(within(folha).getByRole('button', { name: 'Mandar desafio' }))
    expect(await screen.findByRole('button', { name: 'Ver desafio' })).toBeVisible()
    expect(nuvem.estado.desafios).toMatchObject([{ uid: 'a1', semanas: 3, aceito: false }])
  })

  it('meta de 1 dia aparece como 2 antes de mandar', async () => {
    const user = userEvent.setup()
    await db.perfil.update('perfil', { diasPorSemana: 1 })
    await abrir('/amigos/a3', 'lista')
    await user.click(await screen.findByRole('button', { name: 'Desafiar' }))
    expect(await screen.findByText(/você 2 dias, Bruno 3 dias por semana/)).toBeVisible()
  })

  it('topar marca o começo', async () => {
    const user = userEvent.setup()
    await abrir('/amigos')
    await user.click(await screen.findByRole('button', { name: 'Topar o desafio de Bruno' }))
    expect(await screen.findByText('Desafio com Bruno, 2 semanas')).toBeVisible()
  })

  it('recusar some sem bronca', async () => {
    const user = userEvent.setup()
    await abrir('/amigos')
    await user.click(await screen.findByRole('button', { name: 'Agora não, desafio de Bruno' }))
    expect(await screen.findByText('Tudo bem, fica para outra.')).toBeVisible()
    await waitFor(() => expect(screen.queryByText(/Bruno te desafiou/)).toBeNull())
  })

  it('tela aberta até segunda não deixa topar tarde', async () => {
    const user = userEvent.setup()
    await abrir('/amigos')
    const topar = await screen.findByRole('button', { name: 'Topar o desafio de Bruno' })
    definirRelogio('2026-12-14T00:05:00')
    await user.click(topar)
    expect(await screen.findByText('Esse desafio já ia começar. Mande outro.')).toBeVisible()
    expect(nuvem.estado.desafios.find((d) => d.id === 'd2')?.aceito).toBe(false)
  })

  it('sair pede confirmação e acaba para os dois', async () => {
    const user = userEvent.setup()
    await abrir('/amigos')
    await user.click(await screen.findByRole('button', { name: 'Sair do desafio com Juliana' }))
    const aviso = await screen.findByRole('dialog', { name: 'Sair do desafio com Juliana?' })
    expect(nuvem.estado.desafios.some((d) => d.id === 'd1')).toBe(true)
    await user.click(within(aviso).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(nuvem.estado.desafios.some((d) => d.id === 'd1')).toBe(false))
  })

  it('resultado fechado não volta', async () => {
    const user = userEvent.setup()
    await abrir('/amigos', 'resultados')
    await user.click(await screen.findByRole('button', { name: 'Fechar o desafio com Juliana' }))
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Fechar o desafio com Juliana' })).toBeNull(),
    )
    await atualizarAmigos()
    expect((await db.amigos.get('amigos'))?.dispensados).toContain('d-a1')
    expect(screen.queryByRole('button', { name: 'Fechar o desafio com Juliana' })).toBeNull()
  })
})

describe('combinado', () => {
  async function abrirFolha(user: ReturnType<typeof userEvent.setup>) {
    await abrir('/amigos/a1', 'lista')
    await user.click(await screen.findByRole('button', { name: 'Combinar treino' }))
    return screen.findByRole('dialog', { name: 'Combinar com Juliana' })
  }

  it('chama com dia, hora e lugar', async () => {
    const user = userEvent.setup()
    const folha = await abrirFolha(user)
    expect(within(folha).getByText(/Se só um treinar, ninguém fica sabendo/)).toBeVisible()
    expect(within(folha).getByLabelText('Dia').querySelectorAll('option')).toHaveLength(15)
    await user.selectOptions(within(folha).getByLabelText('Dia'), '2026-12-11')
    await user.selectOptions(within(folha).getByLabelText('Hora'), '19:00')
    const onde = within(folha).getByLabelText('Onde (opcional)')
    await user.clear(onde)
    await user.type(onde, 'Parque da Cidade')
    await user.click(within(folha).getByRole('button', { name: 'Chamar Juliana' }))
    await waitFor(() =>
      expect(nuvem.estado.combinados).toMatchObject([
        { uid: 'a1', data: '2026-12-11', hora: '19:00', onde: 'Parque da Cidade' },
      ]),
    )
  })

  it('"Onde" com link é recusado e nada é mandado', async () => {
    const user = userEvent.setup()
    const folha = await abrirFolha(user)
    const onde = within(folha).getByLabelText('Onde (opcional)')
    await user.clear(onde)
    await user.type(onde, 'http://x.com')
    await user.click(within(folha).getByRole('button', { name: 'Chamar Juliana' }))
    expect(await within(folha).findByText('Use só letras, números e espaço.')).toBeVisible()
    expect(onde).toHaveAttribute('aria-invalid', 'true')
    expect(onde).toHaveFocus()
    expect(nuvem.estado.combinados).toEqual([])
  })

  it('topar e cancelar', async () => {
    const user = userEvent.setup()
    await abrir('/amigos')
    await user.click(await screen.findByRole('button', { name: 'Topar o treino com Bruno' }))
    await user.click(await screen.findByRole('button', { name: 'Cancelar o treino com Bruno' }))
    const aviso = await screen.findByRole('dialog', { name: 'Cancelar o treino com Bruno?' })
    await user.click(within(aviso).getByRole('button', { name: 'Cancelar treino' }))
    await waitFor(() => expect(nuvem.estado.combinados.some((c) => c.uid === 'a3')).toBe(false))
  })

  it('se os dois treinaram, mostra as moedas; se não, some sem dizer quem faltou', async () => {
    await abrir('/amigos')
    const combinados = await secao('Combinados')
    expect(within(combinados).getByText('+20 moedas')).toBeVisible()
    nuvem.estado.combinados = nuvem.estado.combinados
      .filter((c) => c.id === 'c1')
      .map((c) => ({ ...c, osDoisTreinaram: false }))
    await atualizarAmigos()
    await waitFor(() => expect(screen.queryByText('Combinados')).toBeNull())
    expect(document.body.textContent).not.toMatch(/falt(ou|aram)/i)
  })
})

describe('Hoje', () => {
  it('mostra o combinado do dia e o desafio', async () => {
    await abrir('/')
    const cartao = await secao('Com os amigos')
    expect(within(cartao).getByText('Hoje às 19h com Juliana, na Smart Fit.')).toBeVisible()
    expect(within(cartao).getAllByRole('link')).toHaveLength(2)
    expect(within(cartao).queryByText(/Bruno/)).toBeNull()
  })

  it('sem nada marcado, não ocupa espaço', async () => {
    await abrir('/', 'lista')
    await act(() => new Promise((pronto) => setTimeout(pronto, 300)))
    expect(screen.queryByRole('region', { name: 'Com os amigos' })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })
})

describe('antes de colar o SQL', () => {
  it('a lista de amigos continua e a novidade fica escondida', async () => {
    await abrir('/amigos', 'sem-sql')
    expect(await screen.findByText('Juliana')).toBeVisible()
    expect(screen.queryByText('Desafios')).toBeNull()
    expect(screen.queryByText('Combinados')).toBeNull()
  })

  it('o perfil do amigo não mostra os botões novos', async () => {
    await abrir('/amigos/a1', 'sem-sql')
    expect(await screen.findByRole('button', { name: 'Remover dos amigos' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Desafiar' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Combinar treino' })).toBeNull()
  })
})

describe('itens da dupla na loja', () => {
  it('1 desafio cumprido libera só as luvas', async () => {
    const user = userEvent.setup()
    await db.perfil.update('perfil', { desafiosCumpridos: ['x1'], compras: [] })
    await abrir('/loja', 'lista')
    const dupla = await secao('Itens da dupla')
    const pegar = await within(dupla).findAllByRole('button', { name: /Pegar$/ })
    expect(pegar).toHaveLength(1)
    await user.click(pegar[0])
    await user.click(await screen.findByRole('button', { name: 'Pegar' }))
    await waitFor(async () =>
      expect((await db.perfil.get('perfil'))?.compras).toContain('luvas-dupla'),
    )
  })
})
