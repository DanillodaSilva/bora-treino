import { act, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { salvarFichaCompleta } from '@/db/repositorios'
import { hojeISO } from '@/dominio/datas'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import { decidirVoltar } from '@/nativo/voltar'
import { Assistente } from '@/pages/FichasProntas'
import RevisaoImportacao from '@/pages/RevisaoImportacao'
import type { Perfil } from '@/tipos'

const perfil = {
  id: 'perfil',
  diasPorSemana: 3,
  objetivo: 'hipertrofia',
  experiencia: 'iniciante',
} as Perfil

function abrir(temFichaAtiva = false) {
  render(
    <MemoryRouter initialEntries={['/fichas-prontas']}>
      <Routes>
        <Route
          path="/fichas-prontas"
          element={<Assistente perfil={perfil} temFichaAtiva={temFichaAtiva} />}
        />
        <Route path="/importar/revisao" element={<RevisaoImportacao />} />
        <Route path="/" element={<p>Tela Hoje</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const continuar = () => screen.getByRole('button', { name: 'Continuar' })

async function ateAsFichas(u: ReturnType<typeof userEvent.setup>) {
  await u.click(screen.getByRole('radio', { name: 'Academia' }))
  await u.click(continuar())
  await screen.findByRole('heading', { name: 'Em quais dias?' })
  await u.click(continuar())
  await screen.findByRole('heading', { name: 'Qual é o seu momento?' })
  await u.click(screen.getByRole('button', { name: 'Ver fichas' }))
  await screen.findByRole('heading', { name: 'Fichas para você' })
}

describe('Assistente de ficha pronta', () => {
  beforeEach(apagarTudo)

  it('segue os 3 passos e mostra a melhor ficha primeiro', async () => {
    const u = abrir()
    expect(continuar()).toBeDisabled()
    await ateAsFichas(u)
    const cartoes = screen.getAllByRole('listitem')
    expect(cartoes).toHaveLength(3)
    expect(cartoes[0]).toHaveTextContent('Combina com você')
    expect(cartoes[0]).toHaveTextContent('Corpo todo em 3 dias')
    expect(cartoes[0]).toHaveTextContent(/3 treinos · cerca de \d+ min/)
    expect(cartoes[1]).not.toHaveTextContent('Combina com você')
  })

  it('voltar mantém as respostas, também pelo botão do Android', async () => {
    const u = abrir()
    await u.click(screen.getByRole('radio', { name: 'Em casa, sem equipamento' }))
    await u.click(continuar())
    await u.click(await screen.findByRole('button', { name: 'Terça' }))
    await u.click(continuar())
    await screen.findByRole('heading', { name: 'Qual é o seu momento?' })
    act(() => expect(decidirVoltar('/fichas-prontas')).toBe('interceptado'))
    expect(await screen.findByRole('button', { name: 'Terça' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await u.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(await screen.findByRole('radio', { name: 'Em casa, sem equipamento' })).toBeChecked()
    expect(decidirVoltar('/fichas-prontas')).toBe('voltar')
  })

  it('não deixa seguir com 7 dias nem com menos de 2', async () => {
    const u = abrir()
    await u.click(screen.getByRole('radio', { name: 'Academia' }))
    await u.click(continuar())
    for (const dia of ['Terça', 'Quinta', 'Sábado', 'Domingo'])
      await u.click(await screen.findByRole('button', { name: dia }))
    expect(screen.getByText('Deixe pelo menos um dia livre.')).toBeInTheDocument()
    expect(continuar()).toBeDisabled()
    for (const dia of ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'])
      await u.click(screen.getByRole('button', { name: dia }))
    expect(screen.getByText('Marque pelo menos 2 dias.')).toBeInTheDocument()
    expect(continuar()).toBeDisabled()
  })

  it('usa a ficha e guarda a antiga', async () => {
    const antiga = montarFicha(FICHA_EXEMPLO, 'exemplo', hojeISO())
    await salvarFichaCompleta(antiga.ficha, antiga.treinos, antiga.exercicios)
    const u = abrir(true)
    await ateAsFichas(u)
    await u.click(screen.getByRole('button', { name: /Corpo todo em 3 dias/ }))
    const folha = await screen.findByRole('dialog')
    expect(folha).toHaveTextContent('Corpo todo 1')
    expect(folha).toHaveTextContent('Agachamento livre')
    expect(folha).toHaveTextContent('não substitui um profissional de educação física')
    await u.click(within(folha).getByRole('button', { name: 'Usar esta ficha' }))
    expect(await screen.findByText('Trocar a ficha ativa?')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Trocar' }))
    await screen.findByText('Tela Hoje')
    const fichas = await db.fichas.toArray()
    expect(fichas).toHaveLength(2)
    const ativa = fichas.find((f) => f.ativa)!
    expect(ativa).toMatchObject({ nome: 'Corpo todo em 3 dias', origem: 'pronta' })
    const treinos = await db.treinos.where('fichaId').equals(ativa.id).sortBy('ordem')
    expect(treinos.map((t) => t.dias)).toEqual([[1], [3], [5]])
  })

  it('"Editar antes" abre a revisão e voltar devolve a lista de fichas', async () => {
    const u = abrir()
    await ateAsFichas(u)
    await u.click(screen.getByRole('button', { name: /Corpo todo em 3 dias/ }))
    await u.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Editar antes' }),
    )
    await screen.findByRole('heading', { name: 'Revisar ficha' })
    expect(await db.fichas.count()).toBe(0)
    await u.click(screen.getByRole('button', { name: 'Voltar' }))
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Fichas para você' })).toBeInTheDocument(),
    )
  })
})
