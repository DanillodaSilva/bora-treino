import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/banco'
import { carregarDemonstracao } from '@/db/demonstracao'
import { iniciarSessao, seriesDaSessao } from '@/db/repositorios'
import { definirRelogio } from '@/dominio/datas'
import Exercicio from '@/pages/Exercicio'
import Progresso from '@/pages/Progresso'
import Sessao from '@/pages/Sessao'

const AGACHAMENTO = 'agachamento livre'
const PAGINA = `/progresso/exercicio/${encodeURIComponent(AGACHAMENTO)}`

function abrir(caminho: string) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/progresso" element={<Progresso />} />
        <Route path="/progresso/exercicio/:chave" element={<Exercicio />} />
        <Route path="/sessao/:id" element={<Sessao />} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  )
}

async function desfazer(aviso: string) {
  const item = (await screen.findByText(aviso)).closest('li')!
  await userEvent.click(within(item).getByRole('button', { name: 'Desfazer' }))
}

const plano = async () => (await db.exercicios.toArray()).find((e) => e.chave === AGACHAMENTO)
const perfil = async () => (await db.perfil.get('perfil'))!

async function comecarPernas() {
  const treino = (await db.treinos.toArray()).find((t) => t.letra === 'C')!
  const exercicios = await db.exercicios.where('treinoId').equals(treino.id).sortBy('ordem')
  return iniciarSessao(treino, exercicios, '2026-12-07')
}

beforeEach(async () => {
  definirRelogio('2026-12-07T09:30:00')
  await carregarDemonstracao('parado')
})

describe('exercício parado há 4 semanas', () => {
  it('só muda as repetições depois do botão, e o Desfazer volta', async () => {
    const user = userEvent.setup()
    abrir(PAGINA)
    expect(await screen.findByText('Parado há 4 semanas')).toBeInTheDocument()
    expect(
      screen.getByText(/^Seu melhor continua em .+ de 1RM estimado\. Isso é normal\./),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Mudar as repetições' }))
    const folha = await screen.findByRole('dialog', { name: 'Mudar as repetições' })
    expect(within(folha).getByText('8 a 10 com 70 kg')).toBeInTheDocument()
    expect(within(folha).getByText('6 a 8 com 70 kg')).toBeInTheDocument()
    expect(await plano()).toMatchObject({ repsMin: 8, repsMax: 10 })

    await user.click(within(folha).getByRole('button', { name: 'Mudar na ficha' }))
    await waitFor(async () =>
      expect(await plano()).toMatchObject({
        repsMin: 6,
        repsMax: 8,
        recomecarCom: { valor: 70, desde: '2026-12-07' },
      }),
    )
    await waitFor(() => expect(screen.queryByText('Parado há 4 semanas')).not.toBeInTheDocument())
    await desfazer('Ficha mudada: 6 a 8 repetições')
    await waitFor(async () => expect(await plano()).toMatchObject({ repsMin: 8, repsMax: 10 }))
  })

  it('a troca pergunta antes de mexer na ficha', async () => {
    const user = userEvent.setup()
    abrir(PAGINA)
    await user.click(await screen.findByRole('button', { name: 'Trocar por um parecido' }))
    const folha = await screen.findByRole('dialog', { name: 'Trocar exercício' })
    await user.click(within(folha).getByRole('button', { name: /^Agachamento hack/ }))
    const pergunta = await screen.findByText(
      /^Trocar Agachamento livre por Agachamento hack na ficha\?$/,
    )
    expect(await plano()).toBeDefined()
    await user.click(screen.getByRole('button', { name: 'Trocar na ficha' }))
    await waitFor(async () => expect(await plano()).toBeUndefined())
    expect(pergunta).not.toBeInTheDocument()
    await desfazer('Trocado por Agachamento hack')
    await waitFor(async () => expect(await plano()).toBeDefined())
  })

  it('começa a semana leve, mostra até quando e deixa voltar ao normal', async () => {
    const user = userEvent.setup()
    abrir(PAGINA)
    await user.click(await screen.findByRole('button', { name: 'Semana leve' }))
    const folha = await screen.findByRole('dialog', { name: 'Semana leve' })
    expect(within(folha).getByText('4 séries com 70 kg')).toBeInTheDocument()
    expect(within(folha).getByText('3 séries com 62,5 kg')).toBeInTheDocument()
    await user.click(within(folha).getByRole('button', { name: 'Começar semana leve' }))
    expect(await screen.findByText(/^Até 13\/12, com 10% menos carga/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Voltar ao normal agora' }))
    await waitFor(async () => expect((await perfil()).semanasLeves).toEqual([]))
    expect(await screen.findByText('Parado há 4 semanas')).toBeInTheDocument()
  })

  it('"Agora não" some com o aviso no exercício e no Progresso', async () => {
    const user = userEvent.setup()
    const progresso = abrir('/progresso?aba=cargas')
    expect(await screen.findByRole('heading', { name: 'Parados há 4 semanas' })).toBeInTheDocument()
    progresso.unmount()
    const pagina = abrir(PAGINA)
    await user.click(await screen.findByRole('button', { name: 'Agora não' }))
    await waitFor(async () =>
      expect((await perfil()).estagnacaoIgnorada).toEqual({ [AGACHAMENTO]: '2026-12-07' }),
    )
    pagina.unmount()
    abrir('/progresso?aba=cargas')
    expect(await screen.findByRole('region', { name: 'Exercícios' })).toBeInTheDocument()
    expect(screen.queryByText('Parados há 4 semanas')).not.toBeInTheDocument()
  })

  it('no treino, o selo abre as opções e o treino de hoje não muda', async () => {
    const user = userEvent.setup()
    const sessao = await comecarPernas()
    abrir(`/sessao/${sessao.id}`)
    await user.click(
      await screen.findByRole('button', {
        name: 'Agachamento livre está parado há 4 semanas. Ver opções',
      }),
    )
    await user.click(await screen.findByRole('button', { name: 'Semana leve' }))
    expect(await screen.findByText(/O treino de hoje continua como está\.$/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Começar semana leve' }))
    await waitFor(async () => expect((await perfil()).semanasLeves).toHaveLength(1))
    const series = (await seriesDaSessao(sessao.id)).filter((s) => s.chave === AGACHAMENTO)
    expect(series).toHaveLength(4)
    expect(series.some((s) => s.leve)).toBe(false)
  })
})

describe('metas no Progresso', () => {
  it('lista as ativas e as batidas', async () => {
    await carregarDemonstracao('meta')
    abrir('/progresso?aba=cargas')
    const secao = await screen.findByRole('region', { name: 'Minhas metas' })
    expect(within(secao).getByText('100 kg × 1')).toBeInTheDocument()
    expect(within(secao).getByText('Metas batidas (1)')).toBeInTheDocument()
  })
})
