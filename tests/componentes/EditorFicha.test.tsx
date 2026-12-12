import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect, useState } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'
import { EditorFicha } from '@/components/shared/EditorFicha'
import { apagarTudo } from '@/db/backup'
import { exercicioVazio, rascunhoVazio, type RascunhoFicha } from '@/importacao/tipos'

const visto: { atual?: RascunhoFicha } = {}

function guardar(r: RascunhoFicha) {
  visto.atual = r
}

function Tela({ nomes }: { nomes: string[] }) {
  const [r, setR] = useState(() => {
    const inicial = rascunhoVazio('2026-12-07')
    inicial.treinos[0].exercicios = nomes.map((n) => exercicioVazio(n))
    return inicial
  })
  useEffect(() => guardar(r), [r])
  return <EditorFicha rascunho={r} aoMudar={setR} />
}

const exercicios = () => visto.atual!.treinos[0].exercicios

beforeEach(async () => {
  await apagarTudo()
})

describe('EditorFicha: bi-set', () => {
  it('junta com o próximo, vira tri-set e separa', async () => {
    const u = userEvent.setup()
    render(<Tela nomes={['Supino reto', 'Remada curvada', 'Rosca direta']} />)

    await u.click(screen.getByRole('button', { name: 'Opções de Supino reto' }))
    await u.click(await screen.findByRole('button', { name: 'Juntar com o próximo' }))
    expect(await screen.findByText('Bi-set')).toBeInTheDocument()
    expect(exercicios()[0].conjunto).toBeTruthy()
    expect(exercicios()[1].conjunto).toBe(exercicios()[0].conjunto)
    expect(exercicios()[2].conjunto ?? null).toBeNull()

    await u.click(await screen.findByRole('button', { name: 'Opções de Remada curvada' }))
    await u.click(await screen.findByRole('button', { name: 'Juntar com o próximo' }))
    expect(await screen.findByText('Tri-set')).toBeInTheDocument()

    await u.click(await screen.findByRole('button', { name: 'Opções de Rosca direta' }))
    expect(screen.queryByRole('button', { name: 'Juntar com o próximo' })).toBeNull()
    await u.click(await screen.findByRole('button', { name: 'Separar' }))
    expect(await screen.findByText('Bi-set')).toBeInTheDocument()
    expect(exercicios()[2].conjunto).toBeNull()
  })

  it('apagar um dos dois desfaz o bi-set', async () => {
    const u = userEvent.setup()
    render(<Tela nomes={['Supino reto', 'Remada curvada']} />)
    await u.click(screen.getByRole('button', { name: 'Opções de Supino reto' }))
    await u.click(await screen.findByRole('button', { name: 'Juntar com o próximo' }))
    await u.click(await screen.findByRole('button', { name: 'Opções de Remada curvada' }))
    await u.click(await screen.findByRole('button', { name: 'Editar exercício' }))
    await u.click(await screen.findByRole('button', { name: 'Apagar exercício' }))
    expect(exercicios()).toHaveLength(1)
    expect(exercicios()[0].conjunto).toBeNull()
  })
})

describe('EditorFicha: repetições ou tempo', () => {
  it('prancha nova já vem em tempo, de 30 a 45 s', async () => {
    const u = userEvent.setup()
    render(<Tela nomes={['Supino reto']} />)
    await u.click(screen.getByRole('button', { name: /Adicionar exercício/ }))
    await u.type(await screen.findByLabelText('Nome'), 'Prancha')
    expect(await screen.findByText('Segundos mín.')).toBeInTheDocument()
    expect(screen.queryByText('Reps mín.')).toBeNull()
    await u.click(screen.getByRole('button', { name: 'Adicionar' }))
    expect(exercicios()[1]).toMatchObject({ tipo: 'tempo', segMin: 30, segMax: 45 })
    expect(await screen.findByText(/30 a 45 s/)).toBeInTheDocument()
  })

  it('barra fixa nova já vem com peso do corpo', async () => {
    const u = userEvent.setup()
    render(<Tela nomes={['Supino reto']} />)
    await u.click(screen.getByRole('button', { name: /Adicionar exercício/ }))
    await u.type(await screen.findByLabelText('Nome'), 'Barra fixa')
    expect(await screen.findByText('Lastro inicial (kg)')).toBeInTheDocument()
  })

  it('trocar para Tempo mostra os segundos e guarda a faixa', async () => {
    const u = userEvent.setup()
    render(<Tela nomes={['Supino reto']} />)
    await u.click(screen.getByRole('button', { name: /^Supino reto/ }))
    await u.click(await screen.findByRole('radio', { name: 'Tempo' }))
    expect(screen.getByText('Segundos máx.')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Salvar exercício' }))
    expect(exercicios()[0]).toMatchObject({ tipo: 'tempo', segMin: 30, segMax: 45 })
  })
})
