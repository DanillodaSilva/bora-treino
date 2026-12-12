import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { iniciarSessao, seriesDaSessao, trocarExercicio } from '@/db/repositorios'
import { normalizarNome } from '@/dominio/formatos'
import { grupoAutomatico } from '@/dominio/grupos'
import Sessao from '@/pages/Sessao'
import { useDescanso } from '@/store/descanso'
import type { ExercicioPlano, Perfil, Treino } from '@/tipos'

const perfil: Perfil = {
  id: 'perfil',
  nome: 'Danillo',
  nascimento: null,
  alturaCm: 177,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 4,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-12-01T10:00:00.000Z',
}
const treino: Treino = { id: 't', fichaId: 'f', letra: 'A', nome: 'Superior', dias: [1], ordem: 0 }

function plano(nome: string, ordem: number, extra: Partial<ExercicioPlano>): ExercicioPlano {
  return {
    id: `ex-${ordem}`,
    treinoId: 't',
    ordem,
    nome,
    chave: normalizarNome(nome),
    grupo: grupoAutomatico(nome),
    series: 2,
    repsMin: 8,
    repsMax: 12,
    repsTexto: null,
    descansoSeg: 60,
    cargaInicialKg: 40,
    incrementoKg: 2.5,
    observacao: null,
    conjunto: 'c1',
    ...extra,
  }
}

const SUPINO = 'Supino reto com barra'
const REMADA = 'Remada curvada com barra'

async function abrir() {
  const exercicios = [plano(SUPINO, 0, { series: 3 }), plano(REMADA, 1, { descansoSeg: 120 })]
  await db.treinos.put(treino)
  await db.exercicios.bulkPut(exercicios)
  const sessao = await iniciarSessao(treino, exercicios, '2026-12-09')
  render(
    <MemoryRouter initialEntries={[`/sessao/${sessao.id}`]}>
      <Routes>
        <Route path="/sessao/:id" element={<Sessao />} />
      </Routes>
    </MemoryRouter>,
  )
  return sessao
}

describe('bi-set na sessão', () => {
  beforeEach(async () => {
    await apagarTudo()
    await db.perfil.put(perfil)
    act(() => useDescanso.getState().encerrar())
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('mostra um cartão por rodada e só descansa no fim dela, com o maior descanso', async () => {
    const user = userEvent.setup()
    await abrir()
    expect(await screen.findByRole('button', { name: /^Bi-set · 3 rodadas/ })).toBeInTheDocument()
    const primeira = screen.getByRole('region', { name: 'Rodada 1' })
    expect(within(primeira).getByText(SUPINO)).toBeInTheDocument()
    expect(within(primeira).getByText(REMADA)).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Rodada 3' })).queryByText(REMADA)).toBeNull()

    await user.click(screen.getByRole('button', { name: `Marcar série 1 de ${SUPINO} como feita` }))
    await screen.findByRole('button', { name: `Desmarcar série 1 de ${SUPINO}` })
    expect(useDescanso.getState().fimEm).toBeNull()
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled())

    await user.click(screen.getByRole('button', { name: `Marcar série 1 de ${REMADA} como feita` }))
    await waitFor(() => expect(useDescanso.getState().totalSeg).toBe(120))
    expect(useDescanso.getState().aviso?.texto).toBe(`Próxima: série 2 de 3 do ${SUPINO}`)
  })

  it('pular um deixa o outro como exercício normal, com o descanso dele', async () => {
    const user = userEvent.setup()
    const sessao = await abrir()
    await user.click(await screen.findByRole('button', { name: `Opções de ${REMADA}` }))
    await user.click(await screen.findByRole('button', { name: 'Pular exercício' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /^Bi-set/ })).toBeNull())
    await user.click(await screen.findByRole('button', { name: 'Marcar série 1 como feita' }))
    await waitFor(() => expect(useDescanso.getState().totalSeg).toBe(60))
    expect(await seriesDaSessao(sessao.id)).toHaveLength(3)
  })

  it('"Como fazer" abre no meio do treino e não mexe no descanso', async () => {
    const user = userEvent.setup()
    const sessao = await abrir()
    act(() => useDescanso.getState().iniciar(sessao.id, 90))
    const antes = useDescanso.getState().fimEm
    await user.click(await screen.findByRole('button', { name: `Opções de ${REMADA}` }))
    await user.click(await screen.findByRole('button', { name: 'Como fazer' }))
    expect(await screen.findByRole('dialog', { name: REMADA })).toBeInTheDocument()
    expect(screen.getByText('Balançar o tronco para ajudar.')).toBeInTheDocument()
    expect(useDescanso.getState().fimEm).toBe(antes)
  })

  it('trocar um exercício mantém o conjunto', async () => {
    const sessao = await abrir()
    await screen.findByRole('button', { name: /^Bi-set/ })
    await act(async () => {
      await trocarExercicio(sessao.id, 1, 'Remada baixa', false)
    })
    expect(
      await screen.findByRole('button', { name: 'Opções de Remada baixa' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Bi-set · 3 rodadas/ })).toBeInTheDocument()
  })

  it('a queda entra na série, aparece na linha e não cria descanso', async () => {
    const user = userEvent.setup()
    const sessao = await abrir()
    await user.click(await screen.findByRole('button', { name: 'Queda' }))
    expect(await screen.findByText('→ 32,5 × 12')).toBeInTheDocument()
    expect(useDescanso.getState().fimEm).toBeNull()
    const gravada = (await seriesDaSessao(sessao.id)).find((s) => s.quedas)
    expect(gravada?.quedas).toEqual([{ cargaKg: 32.5, reps: 12 }])
    await user.click(screen.getByRole('button', { name: 'Tirar queda 1' }))
    await waitFor(() => expect(screen.queryByText(/→/)).toBeNull())
  })
})
