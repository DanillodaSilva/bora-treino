import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { salvarFichaCompleta } from '@/db/repositorios'
import { definirRelogio } from '@/dominio/datas'
import { montarFichaPronta } from '@/dominio/fichasProntas'
import { FICHAS_PRONTAS } from '@/fichas/prontas'
import { montarFicha } from '@/importacao/tipos'
import Calendario from '@/pages/Calendario'
import type { Perfil } from '@/tipos'

describe('Mudar de dia no calendário', () => {
  beforeEach(async () => {
    await apagarTudo()
    definirRelogio('2026-12-07T08:00:00')
    const pronta = FICHAS_PRONTAS.find((f) => f.id === 'abc-3')!
    const { ficha, treinos, exercicios } = montarFicha(
      montarFichaPronta(pronta, [1, 3, 4], 'intermediario'),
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
  })
  afterEach(() => definirRelogio(null))

  it('muda, mostra de onde veio e volta, sem mexer na ficha', async () => {
    const u = userEvent.setup()
    render(
      <MemoryRouter>
        <Calendario />
        <Toaster />
      </MemoryRouter>,
    )
    const dia = (n: string) =>
      screen.findByRole('button', { name: new RegExp(`, ${n} de dezembro`) })
    await u.click(await dia('10'))
    let folha = await screen.findByRole('dialog')
    expect(folha).toHaveTextContent('Planejado: Treino C · Pernas')
    await u.click(within(folha).getByRole('button', { name: 'Mudar de dia' }))
    const livres = within(folha).getByRole('list', { name: 'Dias livres' })
    expect(
      within(livres)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Terça', 'Sexta', 'Sábado', 'Domingo'])
    await u.click(within(livres).getByRole('button', { name: 'Sexta' }))
    expect(await screen.findByText('Pernas na sexta')).toBeInTheDocument()
    await waitFor(async () => expect(await dia('11')).toHaveAccessibleName(/veio de quinta/))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await u.click(await dia('10'))
    expect(await screen.findByRole('dialog')).toHaveTextContent('Pernas passou para sexta')
    await u.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await u.click(await dia('11'))
    folha = await screen.findByRole('dialog')
    expect(folha).toHaveTextContent('Veio de quinta')
    await u.click(within(folha).getByRole('button', { name: 'Voltar para quinta' }))
    await waitFor(async () =>
      expect((await db.perfil.get('perfil'))?.trocasDeDia).toMatchObject([
        { de: '2026-12-10', para: '2026-12-10' },
      ]),
    )
    expect((await db.treinos.toArray()).flatMap((t) => t.dias).sort()).toEqual([1, 3, 4])
  })

  it('dia passado e dia da semana que vem não oferecem a mudança', async () => {
    definirRelogio('2026-12-10T08:00:00')
    const u = userEvent.setup()
    render(
      <MemoryRouter>
        <Calendario />
      </MemoryRouter>,
    )
    for (const n of ['9', '14']) {
      await u.click(await screen.findByRole('button', { name: new RegExp(`, ${n} de dezembro`) }))
      expect(await screen.findByRole('dialog')).toHaveTextContent('Planejado')
      expect(screen.queryByRole('button', { name: 'Mudar de dia' })).not.toBeInTheDocument()
      await u.keyboard('{Escape}')
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }
  })
})
