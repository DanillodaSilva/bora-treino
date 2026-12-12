import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FolhaRegistro } from '@/components/sessao/FolhaRegistro'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { salvarComoRegistrar } from '@/db/comoRegistrar'
import type { Perfil, Serie } from '@/tipos'

const CHAVE = 'flexao de braco'
const kg = { unidade: 'kg' as const, kgPorPlaca: null }
const corpo = { unidade: 'corpo' as const, kgPorPlaca: null, pctCorpo: 65 }

function feita(id: string, cargaKg: number | null): Serie {
  return {
    id,
    sessaoId: 's',
    exercicioId: null,
    nomeExercicio: 'Flexão de braço',
    chave: CHAVE,
    grupo: 'peito',
    ordemExercicio: 0,
    ordem: 0,
    cargaKg,
    reps: 10,
    feita: true,
    feitaEm: '2026-12-01T10:00:00.000Z',
  }
}

const perfil: Perfil = {
  id: 'perfil',
  nome: 'Danillo',
  nascimento: null,
  alturaCm: 177,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 3,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-11-01T10:00:00.000Z',
}

async function preparar(series: Serie[], pesoKg: number | null = 82.4) {
  await apagarTudo()
  await db.perfil.put(perfil)
  await db.sessoes.put({
    id: 's',
    data: '2026-12-01',
    treinoId: null,
    nomeTreino: 'Treino',
    tipo: 'completa',
    status: 'concluida',
    inicio: '2026-12-01T10:00:00.000Z',
    fim: '2026-12-01T11:00:00.000Z',
    sensacao: null,
    notas: null,
  })
  await db.series.bulkPut(series)
  if (pesoKg) {
    await db.pesagens.put({ id: 'p', data: '2026-12-01', pesoKg, cinturaCm: null, nota: null })
  }
}

function abrir(config: typeof kg | typeof corpo, tempo = false) {
  const aoFechar = vi.fn()
  render(
    <FolhaRegistro
      aberta
      nome="Flexão de braço"
      chave={CHAVE}
      config={config}
      tempo={tempo}
      aoFechar={aoFechar}
      aoSalvar={(escolha) => salvarComoRegistrar(CHAVE, escolha)}
    />,
  )
  return aoFechar
}

describe('FolhaRegistro', () => {
  beforeEach(() => preparar([feita('a', null), feita('b', null)]))

  it('peso do corpo com a caixa desmarcada não altera nenhuma série antiga', async () => {
    const user = userEvent.setup()
    const antes = await db.series.toArray()
    const aoFechar = abrir(kg)
    await user.click(await screen.findByRole('radio', { name: 'Peso do corpo' }))
    expect(
      await screen.findByText(
        'Usa a sua última pesagem: 82,4 kg. Este exercício conta 53,5 kg por repetição.',
      ),
    ).toBeInTheDocument()
    expect(
      await screen.findByRole('checkbox', { name: 'Recalcular 2 séries antigas' }),
    ).toHaveAttribute('aria-checked', 'false')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect(await db.series.toArray()).toEqual(antes)
    expect((await db.perfil.get('perfil'))?.unidades?.[CHAVE]).toEqual(corpo)
  })

  it('mostra a diferença antes de recalcular', async () => {
    const user = userEvent.setup()
    const aoFechar = abrir(corpo)
    await user.click(await screen.findByRole('checkbox', { name: 'Recalcular 2 séries antigas' }))
    expect(await screen.findByText('Volume total: +1.070 kg')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect((await db.series.get('a'))?.cargaKg).toBe(53.5)
  })

  it('com carga anotada, pergunta o que era antes de salvar', async () => {
    await preparar([feita('a', 10)])
    const user = userEvent.setup()
    const aoFechar = abrir(corpo)
    await user.click(await screen.findByRole('checkbox', { name: 'Recalcular 1 série antiga' }))
    expect(
      screen.getByText('Nessas séries você anotou carga (ex.: 10 kg). O que era?'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Escolha o que era a carga.')
    expect(aoFechar).not.toHaveBeenCalled()
    await user.click(screen.getByRole('radio', { name: 'Lastro' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect(await db.series.get('a')).toMatchObject({ ajusteKg: 10, cargaKg: 63.5 })
  })

  it('com tempo marcado, o peso do corpo some', async () => {
    const user = userEvent.setup()
    abrir(corpo)
    await user.click(await screen.findByRole('radio', { name: 'Tempo' }))
    expect(screen.queryByRole('radio', { name: 'Peso do corpo' })).toBeNull()
    expect(screen.getByRole('radio', { name: 'Quilos' })).toBeChecked()
    expect(
      await screen.findByRole('checkbox', {
        name: 'As repetições antigas eram segundos (2 séries)',
      }),
    ).toBeInTheDocument()
  })

  it('sem pesagem, pede o peso e cria a pesagem ao salvar', async () => {
    await preparar([], null)
    const user = userEvent.setup()
    const aoFechar = abrir(corpo)
    const campo = await screen.findByRole('textbox', { name: 'Seu peso hoje (kg)' })
    await user.type(campo, '80{Enter}')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))
    await waitFor(() => expect(aoFechar).toHaveBeenCalled())
    expect((await db.pesagens.toArray()).map((p) => p.pesoKg)).toEqual([80])
  })
})
