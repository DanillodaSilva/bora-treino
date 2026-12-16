import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { CamposCardio } from '@/components/sessao/CamposCardio'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { iniciarSessao } from '@/db/repositorios'
import Sessao from '@/pages/Sessao'
import type { Cardio, Treino } from '@/tipos'

const treino: Treino = { id: 't', fichaId: 'f', letra: 'A', nome: 'Superior', dias: [1], ordem: 0 }

describe('cardio ao concluir', () => {
  beforeEach(apagarTudo)

  it('sem distância são 2 toques a partir da folha', async () => {
    const user = userEvent.setup()
    const { id } = await iniciarSessao(treino, [], '2026-12-09')
    render(
      <MemoryRouter initialEntries={[`/sessao/${id}`]}>
        <Routes>
          <Route path="/sessao/:id" element={<Sessao />} />
          <Route path="/sessao/:id/resumo" element={<p>resumo do treino</p>} />
        </Routes>
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('button', { name: 'Concluir' }))
    await user.click(await screen.findByRole('radio', { name: '20 min' }))
    await user.click(screen.getByRole('button', { name: 'Concluir' }))
    expect(await screen.findByText('resumo do treino')).toBeInTheDocument()
    const salva = (await db.sessoes.get(id))!
    expect(salva.cardioMin).toBe(20)
    expect(salva.cardios).toMatchObject([{ tipo: 'esteira', minutos: 20, distanciaKm: null }])
  })

  it('já vem com o último tipo, e o tipo sem distância limpa o campo', async () => {
    await db.sessoes.put({
      id: 'velha',
      data: '2026-12-01',
      treinoId: null,
      nomeTreino: 'Cardio',
      tipo: 'checkin',
      status: 'concluida',
      inicio: null,
      fim: null,
      sensacao: null,
      notas: null,
      cardioMin: 10,
      cardios: [{ id: 'c', tipo: 'bike', minutos: 10, distanciaKm: 4 }],
    })
    const user = userEvent.setup()
    let atual: Cardio[] = []
    function Campos() {
      const [cardios, setCardios] = useState<Cardio[]>([])
      atual = cardios
      return <CamposCardio titulo="Fez cardio?" cardios={cardios} aoMudar={setCardios} />
    }
    render(<Campos />)
    await new Promise((r) => setTimeout(r, 50))
    await user.click(screen.getByRole('radio', { name: '10 min' }))
    expect(screen.getByRole('radio', { name: 'Bike' })).toBeChecked()
    const distancia = screen.getByLabelText('Distância (opcional)')
    await user.type(distancia, '42{Enter}')
    expect(screen.getByText(/42 km · 252,0 km\/h/)).toBeInTheDocument()
    expect(screen.getByText('Confira a distância.')).toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Corda' }))
    expect(screen.queryByLabelText('Distância (opcional)')).not.toBeInTheDocument()
    expect(atual).toMatchObject([{ tipo: 'corda', minutos: 10, distanciaKm: null }])
    for (let i = 0; i < 4; i++)
      await user.click(screen.getByRole('button', { name: 'Adicionar outro' }))
    expect(atual).toHaveLength(5)
    expect(screen.queryByRole('button', { name: 'Adicionar outro' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('radio', { name: 'Não' }))
    expect(atual).toHaveLength(4)
  })
})
