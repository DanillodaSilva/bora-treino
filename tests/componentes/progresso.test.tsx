import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PainelMusculos } from '@/components/musculos/PainelMusculos'
import { resumoMes } from '@/dominio/resumoMes'
import ResumoMes from '@/pages/ResumoMes'
import { numerosDaImagem, cortarNome, textoCompartilhar } from '@/resumo/imagem'
import type { Perfil, Serie, Sessao } from '@/tipos'

const mocks = vi.hoisted(() => ({ dados: undefined as unknown }))
vi.mock('@/app/useResumoMes', () => ({ useResumoMes: () => mocks.dados }))

const PERFIL: Perfil = {
  id: 'perfil',
  nome: 'Dani',
  nascimento: null,
  alturaCm: 170,
  pesoMetaKg: null,
  objetivo: 'hipertrofia',
  diasPorSemana: 3,
  experiencia: 'intermediario',
  nomeMascote: 'Capi',
  criadoEm: '2026-11-01T10:00:00.000Z',
}

const sessao = (id: string, data: string): Sessao => ({
  id,
  data,
  treinoId: null,
  nomeTreino: 'Treino A',
  tipo: 'completa',
  status: 'concluida',
  inicio: `${data}T10:00:00.000Z`,
  fim: `${data}T11:00:00.000Z`,
  sensacao: null,
  notas: null,
})

const series = (sessaoId: string, quantidade: number): Serie[] =>
  Array.from({ length: quantidade }, (_, i) => ({
    id: `${sessaoId}-${i}`,
    sessaoId,
    exercicioId: null,
    nomeExercicio: 'Supino reto',
    chave: 'supino reto',
    grupo: 'peito',
    ordemExercicio: 0,
    ordem: i,
    cargaKg: 60,
    reps: 10,
    feita: true,
    feitaEm: null,
  }))

describe('mapa do corpo', () => {
  const historico = { sessoes: [sessao('s1', '2026-12-08')], series: series('s1', 12) }

  it('cada região diz as séries e o toque abre a folha com o número certo', async () => {
    render(
      <MemoryRouter>
        <PainelMusculos perfil={PERFIL} ficha={null} historico={historico} hoje="2026-12-09" />
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('button', { name: 'Ombros: 0 séries' })).toHaveLength(2)
    await userEvent.click(screen.getByRole('button', { name: 'Peito: 12 séries' }))
    const folha = await screen.findByRole('dialog', { name: 'Peito' })
    expect(folha).toHaveTextContent('12 séries esta semana · meta 10 a 16')
    expect(folha).toHaveTextContent('Última vez: ontem')
    expect(folha).toHaveTextContent('Supino reto')
  })

  it('sem treinos, convida a treinar e não lista resumos', () => {
    render(
      <MemoryRouter>
        <PainelMusculos
          perfil={PERFIL}
          ficha={null}
          historico={{ sessoes: [], series: [] }}
          hoje="2026-12-09"
        />
      </MemoryRouter>,
    )
    expect(screen.getByText('Treine para ver seus músculos aqui')).toBeInTheDocument()
    expect(screen.queryByText('Resumos dos meses')).not.toBeInTheDocument()
  })

  it('na segunda sem séries, mostra "Semana começando" e oferece 7 dias', () => {
    render(
      <MemoryRouter>
        <PainelMusculos
          perfil={PERFIL}
          ficha={null}
          historico={{ sessoes: [sessao('s0', '2026-12-05')], series: series('s0', 4) }}
          hoje="2026-12-07"
        />
      </MemoryRouter>,
    )
    expect(screen.getByText('Semana começando')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver 7 dias' })).toBeInTheDocument()
  })
})

const RESUMO = resumoMes({
  mes: '2026-11',
  sessoes: [sessao('n1', '2026-11-10'), sessao('n2', '2026-11-12')],
  series: [...series('n1', 4), ...series('n2', 4)],
  diasPorSemana: 3,
})

describe('stories do resumo', () => {
  beforeEach(() => {
    mocks.dados = { perfil: PERFIL, itens: {}, resumo: RESUMO }
  })

  function abrir() {
    const router = createMemoryRouter(
      [
        { path: '/progresso', element: <p>Progresso</p> },
        { path: '/resumo/:mes', element: <ResumoMes /> },
      ],
      { initialEntries: ['/progresso', '/resumo/2026-11'], initialIndex: 1 },
    )
    render(<RouterProvider router={router} />)
    return router
  }
  const cartao = (nome: string) => screen.findByRole('region', { name: nome })

  it('as setas navegam, sem passar do começo nem do fim', async () => {
    abrir()
    await cartao('Treinos do mês')
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    await cartao('Treinos do mês')
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    await cartao('Volume do mês')
    for (let i = 0; i < 9; i++) fireEvent.keyDown(window, { key: 'ArrowRight' })
    await cartao('Próximo mês')
    expect(screen.getByRole('button', { name: 'Compartilhar' })).toBeInTheDocument()
  })

  it('a seta pausa e o botão continua', async () => {
    abrir()
    await cartao('Treinos do mês')
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar' }))
    expect(screen.getByRole('button', { name: 'Pausar' })).toBeInTheDocument()
  })

  it('Esc fecha e volta', async () => {
    const router = abrir()
    await cartao('Treinos do mês')
    await act(async () => {
      fireEvent.keyDown(window, { key: 'Escape' })
    })
    expect(router.state.location.pathname).toBe('/progresso')
  })

  it('mês sem resumo volta para o Progresso', async () => {
    mocks.dados = null
    const router = abrir()
    expect(await screen.findByText('Progresso')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/progresso')
  })
})

describe('imagem do resumo', () => {
  it('corta o nome da Capi em 18 caracteres', () => {
    expect(cortarNome('Capi')).toBe('Capi')
    expect(cortarNome('Capivara da Silva Sauro')).toBe('Capivara da Silva…')
    expect([...cortarNome('A'.repeat(30))]).toHaveLength(18)
  })

  it('monta os números e o texto com singular e plural', () => {
    expect(numerosDaImagem(RESUMO).map((n) => `${n.valor} ${n.rotulo}`)).toEqual([
      '2 treinos',
      '4,8 toneladas',
      '0 recordes',
      '0 semanas seguidas',
    ])
    expect(textoCompartilhar({ ...RESUMO, treinos: 14, toneladas: 18.4 })).toBe(
      'Meu mês no Bora: 14 treinos e 18,4 toneladas levantadas.',
    )
    expect(textoCompartilhar({ ...RESUMO, treinos: 1, volumeKg: 0 })).toBe(
      'Meu mês no Bora: 1 treino.',
    )
  })
})
