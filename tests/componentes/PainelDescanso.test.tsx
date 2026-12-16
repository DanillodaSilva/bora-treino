import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { definirRelogio } from '@/dominio/datas'
import Progresso from '@/pages/Progresso'
import type { Perfil } from '@/tipos'

describe('mapa de descanso', () => {
  beforeEach(async () => {
    await apagarTudo()
    definirRelogio('2026-12-16T11:00:00')
    await db.perfil.put({
      id: 'perfil',
      nome: 'Ana',
      diasPorSemana: 3,
      experiencia: 'iniciante',
      criadoEm: '2026-12-01T12:00:00.000Z',
    } as Perfil)
    const fim = new Date('2026-12-15T11:00:00').toISOString()
    await db.sessoes.put({
      id: 's',
      data: '2026-12-15',
      treinoId: null,
      nomeTreino: 'Peito',
      tipo: 'completa',
      status: 'concluida',
      inicio: fim,
      fim,
      sensacao: null,
      notas: null,
    })
    await db.series.bulkPut(
      Array.from({ length: 8 }, (_, i) => ({
        id: `x${i}`,
        sessaoId: 's',
        exercicioId: null,
        nomeExercicio: 'Supino reto com barra',
        chave: 'supino reto com barra',
        grupo: 'peito' as const,
        ordemExercicio: 0,
        ordem: i,
        cargaKg: 40,
        reps: 10,
        feita: true,
        feitaEm: fim,
      })),
    )
  })
  afterEach(() => definirRelogio(null))

  it('mostra o estado em texto, não só em cor, e o treino que pesou', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter initialEntries={['/progresso?aba=musculos']}>
        <Progresso />
      </MemoryRouter>,
    )
    await user.click(await screen.findByRole('radio', { name: 'Descanso' }))
    const lista = await screen.findByRole('list', { name: 'Descanso por músculo' })
    const [primeiro] = within(lista).getAllByRole('button')
    expect(primeiro).toHaveTextContent('PeitoCansado · pronto na sexta')
    expect(within(lista).getAllByText('Descansado · pronto')).toHaveLength(10)
    expect(screen.getByRole('button', { name: 'Peito: Cansado · pronto na sexta' })).toBeVisible()
    expect(screen.getByText(/É uma estimativa pelo tempo e pelas séries/)).toBeInTheDocument()
    await user.click(primeiro)
    const folha = await screen.findByRole('dialog', { name: 'Peito' })
    expect(folha).toHaveTextContent('33%')
    expect(folha).toHaveTextContent('ontem, 8 séries')
  })
})
