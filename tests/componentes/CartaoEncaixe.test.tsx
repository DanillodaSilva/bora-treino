import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { registrarCheckin, salvarFichaCompleta } from '@/db/repositorios'
import { definirRelogio } from '@/dominio/datas'
import { montarFichaPronta } from '@/dominio/fichasProntas'
import { FICHAS_PRONTAS } from '@/fichas/prontas'
import { montarFicha } from '@/importacao/tipos'
import Hoje from '@/pages/Hoje'
import type { Perfil } from '@/tipos'

async function preparar() {
  definirRelogio('2026-12-07T08:00:00')
  const pronta = FICHAS_PRONTAS.find((f) => f.id === 'abc-3')!
  const { ficha, treinos, exercicios } = montarFicha(
    montarFichaPronta(pronta, [1, 2, 3], 'intermediario'),
    'pronta',
    '2026-12-07',
  )
  await db.perfil.put({
    id: 'perfil',
    nome: 'Ana',
    diasPorSemana: 3,
    criadoEm: '2026-12-01T12:00:00.000Z',
  } as Perfil)
  await salvarFichaCompleta(ficha, treinos, exercicios)
  await registrarCheckin('2026-12-07', treinos[0])
  await registrarCheckin('2026-12-08', treinos[1])
  definirRelogio('2026-12-10T08:00:00')
  return treinos
}

function abrir() {
  render(
    <MemoryRouter>
      <Hoje />
      <Toaster />
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const trocas = async () => (await db.perfil.get('perfil'))?.trocasDeDia ?? []
const cartao = () => screen.findByRole('region', { name: /Faltou o Treino C/ })

describe('Cartão de encaixe no Hoje', () => {
  beforeEach(apagarTudo)
  afterEach(() => definirRelogio(null))

  it('encaixa hoje, desfaz e não mexe na ficha', async () => {
    const treinos = await preparar()
    const u = abrir()
    const c = await cartao()
    expect(c).toHaveTextContent('Faltou o Treino C · Pernas na quarta')
    expect(c).toHaveTextContent('Dá para fazer hoje.')
    await u.click(within(c).getByRole('button', { name: 'Encaixar' }))
    await waitFor(() => expect(screen.queryByText(/Faltou o Treino C/)).not.toBeInTheDocument())
    expect(await trocas()).toMatchObject([
      { de: '2026-12-09', para: '2026-12-10', treinoId: treinos[2].id },
    ])
    expect(await screen.findByRole('button', { name: 'Começar treino' })).toBeInTheDocument()
    expect(await screen.findByText('Pernas hoje')).toBeInTheDocument()
    await u.click(screen.getByRole('button', { name: 'Desfazer' }))
    await cartao()
    expect(await trocas()).toMatchObject([{ de: '2026-12-09', para: '2026-12-09' }])
    expect((await db.treinos.get(treinos[2].id))?.dias).toEqual([3])
  })

  it('mostra outros dias, marca o que já fez e deixa pra lá', async () => {
    const treinos = await preparar()
    const u = abrir()
    await u.click(within(await cartao()).getByRole('button', { name: 'Outras opções' }))
    const folha = await screen.findByRole('dialog', { name: 'Outras opções' })
    const dias = within(folha).getByRole('list', { name: 'Dias livres' })
    expect(
      within(dias)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Hoje', 'Sexta', 'Sábado', 'Domingo'])
    await u.click(within(folha).getByRole('button', { name: 'Deixar pra lá' }))
    await waitFor(async () => expect(await trocas()).toMatchObject([{ para: null }]))
    await waitFor(() => expect(screen.queryByText(/Faltou o Treino C/)).not.toBeInTheDocument())
    const aviso = (await screen.findByText('Tudo bem, fica para a próxima')).closest('li')!
    await u.click(within(aviso).getByRole('button', { name: 'Desfazer' }))
    await u.click(within(await cartao()).getByRole('button', { name: 'Outras opções' }))
    await u.click(await screen.findByRole('button', { name: 'Já fiz e não marquei' }))
    await waitFor(async () =>
      expect(await db.sessoes.where('data').equals('2026-12-09').toArray()).toMatchObject([
        { treinoId: treinos[2].id, tipo: 'checkin' },
      ]),
    )
    await waitFor(() => expect(screen.queryByText(/Faltou o Treino C/)).not.toBeInTheDocument())
  })
})
