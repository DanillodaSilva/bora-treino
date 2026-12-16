import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { Toaster } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/banco'
import { carregarDemonstracao, type CenarioDemo } from '@/db/demonstracao'
import { ajustarSerie, iniciarSessao, seriesDaSessao } from '@/db/repositorios'
import { definirRelogio } from '@/dominio/datas'
import Exercicio from '@/pages/Exercicio'
import Hoje from '@/pages/Hoje'
import Perfil from '@/pages/Perfil'
import Progresso from '@/pages/Progresso'
import Sessao from '@/pages/Sessao'
import { useFolhaAcademia } from '@/store/academia'
import { useDescanso } from '@/store/descanso'
import { useUi } from '@/store/ui'

const LEG = 'leg press 45'
const FOLHA = 'Onde você está treinando?'

function abrir(caminho: string) {
  return render(
    <MemoryRouter initialEntries={[caminho]}>
      <Routes>
        <Route path="/" element={<Hoje />} />
        <Route path="/perfil" element={<Perfil />} />
        <Route path="/progresso" element={<Progresso />} />
        <Route path="/progresso/exercicio/:chave" element={<Exercicio />} />
        <Route path="/sessao/:id" element={<Sessao />} />
      </Routes>
      <Toaster />
    </MemoryRouter>,
  )
}

const perfil = async () => (await db.perfil.get('perfil'))!
const visiveis = async () => ((await perfil()).academias ?? []).filter((a) => !a.apagada)

async function preparar(cenario: CenarioDemo) {
  definirRelogio('2026-12-09T09:30:00')
  await carregarDemonstracao(cenario)
}

async function comecarPernas() {
  const treino = (await db.treinos.toArray()).find((t) => t.letra === 'C')!
  const exercicios = await db.exercicios.where('treinoId').equals(treino.id).sortBy('ordem')
  return iniciarSessao(treino, exercicios, '2026-12-09')
}

const doExercicio = async (sessaoId: string, chave: string) =>
  (await seriesDaSessao(sessaoId)).filter((s) => s.chave === chave)

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn()
  act(() => {
    useFolhaAcademia.getState().fechar()
    useUi.setState({ conviteAcademiaFechado: false })
    useDescanso.getState().encerrar()
  })
})

describe('escolher no Hoje', () => {
  it('cria a primeira em três ações: abrir, digitar e adicionar', async () => {
    await preparar('treino')
    const user = userEvent.setup()
    abrir('/')
    await user.click(await screen.findByRole('button', { name: 'Adicionar academia' }))
    const folha = await screen.findByRole('dialog', { name: FOLHA })
    await user.type(within(folha).getByLabelText('Nova academia'), 'Smart Fit')
    await user.click(within(folha).getByRole('button', { name: 'Adicionar' }))
    expect(
      await screen.findByRole('button', { name: 'Academia: Smart Fit. Trocar' }),
    ).toBeInTheDocument()
    expect(await visiveis()).toMatchObject([{ nome: 'Smart Fit', principal: true }])
  })

  it('troca com dois toques e recusa nome repetido', async () => {
    await preparar('academias')
    const user = userEvent.setup()
    abrir('/')
    await user.click(await screen.findByRole('button', { name: 'Academia: Smart Fit. Trocar' }))
    const folha = await screen.findByRole('dialog', { name: FOLHA })
    await user.type(within(folha).getByLabelText('Nova academia'), 'bluefit')
    await user.click(within(folha).getByRole('button', { name: 'Adicionar' }))
    expect(await within(folha).findByRole('alert')).toBeInTheDocument()
    expect(within(folha).getByLabelText('Nova academia')).toHaveFocus()
    expect(await visiveis()).toHaveLength(2)

    await user.click(within(folha).getByRole('radio', { name: 'Bluefit' }))
    expect(
      await screen.findByRole('button', { name: 'Academia: Bluefit. Trocar' }),
    ).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog', { name: FOLHA })).toBeNull())
  })

  it('o convite fechado não volta', async () => {
    await preparar('treino')
    const user = userEvent.setup()
    const tela = abrir('/')
    await user.click(
      await screen.findByRole('button', { name: 'Não mostrar mais o convite de academias' }),
    )
    expect(screen.queryByText('Treina em mais de uma academia?')).toBeNull()
    tela.unmount()
    abrir('/')
    expect(await screen.findByRole('button', { name: /^Começar/ })).toBeInTheDocument()
    expect(screen.queryByText('Treina em mais de uma academia?')).toBeNull()
  })
})

describe('no meio do treino', () => {
  it('trocar muda só as máquinas, avisa a primeira vez e o Desfazer volta', async () => {
    await preparar('academias')
    const sessao = await comecarPernas()
    const user = userEvent.setup()
    abrir(`/sessao/${sessao.id}`)
    expect((await doExercicio(sessao.id, LEG))[0].cargaKg).toBe(70)

    await user.click(await screen.findByRole('button', { name: 'Academia: Smart Fit. Trocar' }))
    const folha = await screen.findByRole('dialog', { name: FOLHA })
    await user.click(within(folha).getByRole('radio', { name: 'Bluefit' }))
    const aviso = (await screen.findByText('Academia: Bluefit')).closest('li')!
    await waitFor(async () => expect((await doExercicio(sessao.id, LEG))[0].cargaKg).toBe(130))
    expect((await doExercicio(sessao.id, 'agachamento livre'))[0].cargaKg).toBe(40)

    await user.click(await screen.findByRole('button', { name: /^Mesa flexora/ }))
    expect(
      await screen.findByText(/^Primeira vez nesta academia\. Na Smart Fit: 30 kg × 12\.$/),
    ).toBeInTheDocument()

    await user.click(within(aviso).getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect((await doExercicio(sessao.id, LEG))[0].cargaKg).toBe(70))
    expect(
      await screen.findByRole('button', { name: 'Academia: Smart Fit. Trocar' }),
    ).toBeInTheDocument()
  })

  it('a série marcada muda as próximas na tela na hora', async () => {
    await preparar('academias')
    const sessao = await comecarPernas()
    const primeira = (await doExercicio(sessao.id, 'agachamento livre'))[0]
    const user = userEvent.setup()
    abrir(`/sessao/${sessao.id}`)
    expect(await screen.findByRole('button', { name: /^Série 2: 40\s*kg/ })).toBeInTheDocument()
    await ajustarSerie(primeira.id, { cargaKg: 45, reps: 6 })
    await user.click(screen.getByRole('button', { name: 'Marcar série 1 como feita' }))
    for (const n of [2, 3, 4])
      expect(
        await screen.findByRole('button', {
          name: new RegExp(`^Série ${n}: 45\\s*kg, 6 repetições`),
        }),
      ).toBeInTheDocument()
  })
})

describe('evolução por academia', () => {
  it('a página do exercício troca de histórico com o seletor', async () => {
    await preparar('academias')
    const user = userEvent.setup()
    abrir(`/progresso/exercicio/${encodeURIComponent(LEG)}`)
    const seletor = await screen.findByRole('radiogroup', { name: 'Academia' })
    expect(within(seletor).getByRole('radio', { name: 'Smart Fit' })).toBeChecked()
    expect(screen.queryByText(/130\s*kg/)).toBeNull()
    await user.click(within(seletor).getByRole('radio', { name: 'Bluefit' }))
    expect((await screen.findAllByText(/130\s*kg/)).length).toBeGreaterThan(0)
  })

  it('barra não tem seletor', async () => {
    await preparar('academias')
    abrir(`/progresso/exercicio/${encodeURIComponent('agachamento livre')}`)
    expect(await screen.findByRole('heading', { name: 'Agachamento livre' })).toBeInTheDocument()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Treinos' })).toBeInTheDocument(),
    )
    expect(screen.queryByRole('radiogroup', { name: 'Academia' })).toBeNull()
  })

  it('a lista de cargas mostra uma linha por academia', async () => {
    await preparar('academias')
    abrir('/progresso?aba=cargas')
    expect(await screen.findByText('Leg press 45° · Smart Fit')).toBeInTheDocument()
    expect(screen.getByText('Leg press 45° · Bluefit')).toBeInTheDocument()
    expect(screen.getByText('Agachamento livre')).toBeInTheDocument()
  })
})

describe('cartão do Perfil', () => {
  it('renomeia, esconde e o Desfazer traz de volta', async () => {
    await preparar('academias')
    const user = userEvent.setup()
    abrir('/perfil')
    await user.click(await screen.findByRole('button', { name: 'Mudar Bluefit' }))
    const nome = within(await screen.findByRole('dialog', { name: 'Bluefit' })).getByLabelText(
      'Nome',
    )
    await user.clear(nome)
    await user.type(nome, 'Academia do bairro')
    await user.click(screen.getByRole('button', { name: 'Renomear' }))
    await user.click(await screen.findByRole('button', { name: 'Mudar Academia do bairro' }))
    await user.click(await screen.findByRole('button', { name: 'Esconder' }))
    const aviso = (await screen.findByText('Academia do bairro escondida')).closest('li')!
    await waitFor(async () => expect(await visiveis()).toHaveLength(1))
    await user.click(within(aviso).getByRole('button', { name: 'Desfazer' }))
    await waitFor(async () => expect(await visiveis()).toHaveLength(2))
  })
})
