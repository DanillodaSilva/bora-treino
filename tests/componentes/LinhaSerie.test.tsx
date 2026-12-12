import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { db } from '@/db/banco'
import { vibrar } from '@/nativo/vibrar'
import type { ConfigUnidade, Serie } from '@/tipos'
import type { ComponentProps } from 'react'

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

function renderizar(
  atual: Serie,
  aoMarcada = vi.fn(),
  extra: Partial<ComponentProps<typeof LinhaSerie>> = {},
) {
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
      {...extra}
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

  const corpo = { unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo: 100 }
  const placa = { unidade: 'placa' as const, kgPorPlaca: null }
  const semCarga = { ...serie, cargaKg: null }

  it.each<[string, Partial<Serie>, ConfigUnidade | undefined, string]>([
    ['kg', {}, undefined, 'Série 1: 40 kg, 10 repetições. Ajustar'],
    ['placas', { cargaKg: null, placas: 6 }, placa, 'Série 1: 6 placas, 10 repetições. Ajustar'],
    [
      'corpo com lastro',
      { corpoKg: 82.5, ajusteKg: 10, cargaKg: 92.5, reps: 8 },
      corpo,
      'Série 1: peso do corpo mais 10 quilos, 8 repetições. Ajustar',
    ],
    [
      'corpo com ajuda',
      { corpoKg: 82.5, ajusteKg: -20, cargaKg: 62.5, reps: 12 },
      corpo,
      'Série 1: peso do corpo menos 20 quilos, 12 repetições. Ajustar',
    ],
    [
      'tempo',
      { ...semCarga, reps: null, segundos: 75 },
      corpo,
      'Série 1: 1 minuto e 15 segundos. Ajustar',
    ],
    [
      'tempo com carga',
      { cargaKg: 5, reps: null, segundos: 45 },
      undefined,
      'Série 1: 5 quilos, 45 segundos. Ajustar',
    ],
  ])('fala a série em %s', (_, extra, config, nome) => {
    renderizar({ ...serie, ...extra }, undefined, { config })
    expect(screen.getByRole('button', { name: nome })).toBeInTheDocument()
  })

  it('no peso do corpo, mexer no lastro recalcula a carga com o corpo gravado', async () => {
    const user = userEvent.setup()
    const aoMudar = vi.fn()
    const atual = { ...serie, corpoKg: 82.5, ajusteKg: 0, cargaKg: 82.5 }
    renderizar(atual, undefined, { config: corpo, aberta: true, aoMudar })
    await user.click(screen.getByRole('button', { name: 'Diminuir lastro ou ajuda (kg)' }))
    expect(aoMudar).toHaveBeenLastCalledWith({ corpoKg: 82.5, ajusteKg: -2.5, cargaKg: 80 })
    const campo = screen.getByRole('textbox', { name: 'Lastro ou ajuda (kg)' })
    await user.clear(campo)
    await user.type(campo, '-20{Enter}')
    expect(aoMudar).toHaveBeenLastCalledWith({ corpoKg: 82.5, ajusteKg: -20, cargaKg: 62.5 })
    expect(screen.getByText('Negativo é ajuda do elástico ou da máquina.')).toBeInTheDocument()
  })

  it('na série por tempo o campo é em segundos e nunca fica vazio', async () => {
    const user = userEvent.setup()
    const aoMudar = vi.fn()
    const atual = { ...semCarga, reps: null, segundos: 45 }
    renderizar(atual, undefined, { aberta: true, aoMudar })
    expect(screen.queryByRole('textbox', { name: 'Repetições' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Aumentar segundos' }))
    expect(aoMudar).toHaveBeenLastCalledWith({ segundos: 50 })
    aoMudar.mockClear()
    const campo = screen.getByRole('textbox', { name: 'Segundos' })
    await user.clear(campo)
    await user.tab()
    expect(aoMudar).not.toHaveBeenCalled()
  })
})
