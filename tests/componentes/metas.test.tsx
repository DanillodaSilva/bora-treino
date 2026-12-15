import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/banco'
import { carregarDemonstracao } from '@/db/demonstracao'
import { concluirSessao, iniciarSessao, seriesDaSessao } from '@/db/repositorios'
import { definirRelogio } from '@/dominio/datas'
import Exercicio from '@/pages/Exercicio'
import ResumoSessao from '@/pages/ResumoSessao'
import Sessao from '@/pages/Sessao'

vi.mock('@/nativo/vibrar', () => ({
  vibrar: { serie: vi.fn(), sucesso: vi.fn(), fimDescanso: vi.fn() },
}))

const SUPINO = 'supino reto com barra'

function abrir(caminho: string, estado?: unknown) {
  return render(
    <MemoryRouter initialEntries={[{ pathname: caminho, state: estado }]}>
      <Routes>
        <Route path="/progresso/exercicio/:chave" element={<Exercicio />} />
        <Route path="/sessao/:id" element={<Sessao />} />
        <Route path="/sessao/:id/resumo" element={<ResumoSessao />} />
      </Routes>
    </MemoryRouter>,
  )
}

const abrirExercicio = (estado?: unknown) =>
  abrir(`/progresso/exercicio/${encodeURIComponent(SUPINO)}`, estado)

const metas = async () => (await db.perfil.get('perfil'))?.metasCarga ?? []

async function comMeta(alvo: number, reps: number) {
  const lista = (await metas()).map((m) => (m.chave === SUPINO ? { ...m, alvo, reps } : m))
  await db.perfil.update('perfil', { metasCarga: lista })
}

beforeEach(async () => {
  definirRelogio('2026-12-07T09:30:00')
  await carregarDemonstracao('meta')
})

describe('meta no exercício', () => {
  it('mostra a meta, a barra e a previsão', async () => {
    abrirExercicio()
    expect(await screen.findByText('100 kg × 1')).toBeInTheDocument()
    expect(screen.getByText('Hoje: cerca de 84 kg')).toBeInTheDocument()
    expect(screen.getByText(/^No ritmo de agora, por volta de .+ de 2027\.$/)).toBeInTheDocument()
    expect(screen.getByText('É uma estimativa pelos seus últimos treinos.')).toBeInTheDocument()
  })

  it('define uma meta com a sugestão pronta e recusa o que já foi feito', async () => {
    const user = userEvent.setup()
    await db.perfil.update('perfil', { metasCarga: [] })
    abrirExercicio()
    expect(await screen.findByText('Defina uma meta para este exercício')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Definir meta' }))
    const carga = await screen.findByLabelText('Carga (kg)')
    expect(carga).toHaveValue('92,5')

    await user.clear(carga)
    await user.type(carga, '60{Enter}')
    expect(await screen.findByText('Você já fez isso. Escolha um alvo maior.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar meta' })).toBeDisabled()

    await user.clear(carga)
    await user.type(carga, '90{Enter}')
    await user.click(screen.getByRole('button', { name: 'Salvar meta' }))
    expect(await screen.findByText('90 kg × 1')).toBeInTheDocument()
    expect(await metas()).toMatchObject([{ chave: SUPINO, alvo: 90, reps: 1, ate: null }])
  })

  it('a meta parada por troca de unidade pede para refazer', async () => {
    await db.perfil.update('perfil', {
      unidades: { [SUPINO]: { unidade: 'placa', kgPorPlaca: null } },
    })
    abrirExercicio()
    expect(
      await screen.findByText('Este exercício agora é em placas. Refaça a meta.'),
    ).toBeInTheDocument()
  })
})

describe('meta no treino', () => {
  async function comecar() {
    const treino = (await db.treinos.toArray()).find((t) => t.letra === 'A')!
    const exercicios = await db.exercicios.where('treinoId').equals(treino.id).sortBy('ordem')
    return iniciarSessao(treino, exercicios, '2026-12-07')
  }

  it('o selo aparece ao marcar, some ao desmarcar e o resumo comemora', async () => {
    const user = userEvent.setup()
    await comMeta(62.5, 10)
    const sessao = await comecar()
    const tela = abrir(`/sessao/${sessao.id}`)
    const marcar = { name: /^Marcar série 1\b.*como feita$/ }
    await user.click((await screen.findAllByRole('button', marcar))[0])
    expect(await screen.findByText('Meta!')).toBeInTheDocument()
    await user.click((await screen.findAllByRole('button', { name: /^Desmarcar série 1/ }))[0])
    expect((await metas()).find((m) => m.chave === SUPINO)?.batidaEm).toBeNull()
    tela.unmount()

    const [primeira] = (await seriesDaSessao(sessao.id)).filter((s) => s.chave === SUPINO)
    await db.series.update(primeira.id, { feita: true })
    await concluirSessao(sessao.id)
    abrir(`/sessao/${sessao.id}/resumo`)
    expect(
      await screen.findByText('Meta batida: 62,5 kg × 10 no supino reto com barra'),
    ).toBeInTheDocument()
    await act(() => user.click(screen.getByRole('button', { name: 'Nova meta' })))
    expect(await screen.findByRole('dialog', { name: 'Definir meta' })).toBeInTheDocument()
  })
})
