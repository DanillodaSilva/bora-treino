import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { db } from '@/db/banco'
import { vibrar } from '@/nativo/vibrar'
import type { Serie } from '@/tipos'

vi.mock('@/nativo/vibrar', () => ({
  vibrar: { serie: vi.fn(), sucesso: vi.fn(), fimDescanso: vi.fn() },
}))

const serie: Serie = {
  id: 's1',
  sessaoId: 'sessao',
  exercicioId: null,
  nomeExercicio: 'Supino reto com barra',
  chave: 'supino reto com barra',
  grupo: 'peito',
  ordemExercicio: 0,
  ordem: 0,
  cargaKg: 40,
  reps: 10,
  feita: false,
  feitaEm: null,
}

function renderizar(atual: Serie, aoMarcada = vi.fn()) {
  render(
    <LinhaSerie
      serie={atual}
      numero={1}
      incrementoKg={2.5}
      aberta={false}
      aoAlternar={vi.fn()}
      aoMudar={vi.fn()}
      aoMarcada={aoMarcada}
      aoApagar={vi.fn()}
    />,
  )
  return aoMarcada
}

describe('LinhaSerie', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    await db.series.clear()
    await db.series.add(serie)
  })

  it('marcar ✓ grava feita e vibra', async () => {
    const user = userEvent.setup()
    const aoMarcada = renderizar(serie)
    await user.click(screen.getByRole('button', { name: 'Marcar série 1 como feita' }))
    const gravada = await db.series.get('s1')
    expect(gravada?.feita).toBe(true)
    expect(gravada?.feitaEm).not.toBeNull()
    expect(vibrar.serie).toHaveBeenCalledTimes(1)
    expect(aoMarcada).toHaveBeenCalledWith(true)
  })

  it('tocar de novo desmarca sem vibrar', async () => {
    const user = userEvent.setup()
    await db.series.update('s1', { feita: true, feitaEm: '2026-12-07T09:20:00' })
    const aoMarcada = renderizar({ ...serie, feita: true, feitaEm: '2026-12-07T09:20:00' })
    await user.click(screen.getByRole('button', { name: 'Desmarcar série 1' }))
    const gravada = await db.series.get('s1')
    expect(gravada?.feita).toBe(false)
    expect(gravada?.feitaEm).toBeNull()
    expect(vibrar.serie).not.toHaveBeenCalled()
    expect(aoMarcada).toHaveBeenCalledWith(false)
  })
})
