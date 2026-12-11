import { act, render, renderHook, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useAvisosMotivacao } from '@/app/useAvisosMotivacao'
import { CartaoMissoes } from '@/components/motivacao/CartaoMissoes'
import { ComemoracaoMedalhas } from '@/components/motivacao/ComemoracaoMedalhas'
import { somarDias } from '@/dominio/datas'
import { MEDALHAS } from '@/dominio/medalhas'
import type { SemanaMissoes } from '@/dominio/missoes'
import { useUi } from '@/store/ui'
import type { Sessao } from '@/tipos'

const mocks = vi.hoisted(() => ({
  medalhas: [] as { id: string; conquistada: boolean }[],
  perfil: null as Record<string, unknown> | null,
  historico: null as { sessoes: Sessao[]; series: never[] } | null,
  marcar: vi.fn<(ids: string[]) => Promise<void>>(async () => undefined),
  toast: vi.fn(),
}))

vi.mock('@/app/useMissoes', () => ({
  useMedalhas: () => mocks.medalhas,
  useMissoes: () => null,
  useVisualCapi: () => ({ estagio: 0, nome: 'Capi', itens: {} }),
}))
vi.mock('@/db/consultas', () => ({
  usePerfil: () => mocks.perfil,
  useHistorico: () => mocks.historico,
}))
vi.mock('@/db/repositorios', () => ({ marcarMedalhasVistas: mocks.marcar }))
vi.mock('sonner', () => ({ toast: mocks.toast }))

const PERFIL = { id: 'perfil', diasPorSemana: 3, medalhasVistas: [] as string[] }

beforeEach(() => {
  vi.clearAllMocks()
  mocks.perfil = { ...PERFIL }
  mocks.medalhas = []
  mocks.historico = null
  useUi.setState({ missoesVistas: '2026-12-07', escudoAvisado: null, missoesAvisadas: [] })
})

afterEach(() => vi.useRealTimers())

describe('CartaoMissoes', () => {
  it('mostra 1 missão cumprida e 2 em progresso', () => {
    const semana: SemanaMissoes = {
      inicio: '2026-12-07',
      todas: false,
      todasEm: null,
      missoes: [
        {
          id: 'recorde',
          texto: 'Bater 1 recorde',
          atual: 1,
          alvo: 1,
          concluida: true,
          concluidaEm: '2026-12-08',
        },
        {
          id: 'meta',
          texto: 'Treinar 3 dias',
          atual: 2,
          alvo: 3,
          concluida: false,
          concluidaEm: null,
        },
        {
          id: 'cardio',
          texto: 'Fazer 60 min de cardio',
          atual: 20,
          alvo: 60,
          concluida: false,
          concluidaEm: null,
        },
      ],
    }
    render(<CartaoMissoes semana={semana} hoje="2026-12-09" />)
    expect(screen.getByText('(cumprida)')).toBeInTheDocument()
    expect(screen.getByText('+20')).toBeInTheDocument()
    const barras = screen.getAllByRole('progressbar')
    expect(barras.map((b) => b.getAttribute('aria-valuenow'))).toEqual(['1', '2', '20'])
    expect(screen.getByText(/Faltam 5 dias/)).toBeInTheDocument()
  })
})

describe('ComemoracaoMedalhas', () => {
  const montar = () =>
    render(
      <MemoryRouter>
        <ComemoracaoMedalhas />
      </MemoryRouter>,
    )

  it('uma medalha nova: ao fechar grava em medalhasVistas', async () => {
    mocks.medalhas = [
      { id: 'treino-1', conquistada: true },
      { id: 'treino-10', conquistada: false },
    ]
    montar()
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText('Medalha nova!')).toBeInTheDocument()
    expect(within(dialogo).getByText('Primeiro treino')).toBeInTheDocument()
    await userEvent.click(within(dialogo).getAllByRole('button', { name: 'Fechar' })[0])
    expect(mocks.marcar).toHaveBeenCalledWith(['treino-1'])
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('7 medalhas de uma vez: um modal só, e fechar grava as 7', async () => {
    const ids = MEDALHAS.slice(0, 7).map((m) => m.id)
    mocks.medalhas = ids.map((id) => ({ id, conquistada: true }))
    montar()
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText('Você já tinha 7 medalhas!')).toBeInTheDocument()
    expect(within(dialogo).getAllByRole('listitem')).toHaveLength(7)
    await userEvent.click(within(dialogo).getAllByRole('button', { name: 'Fechar' })[0])
    expect(mocks.marcar).toHaveBeenCalledWith(ids)
  })

  it('medalha já vista não abre o modal', () => {
    mocks.medalhas = [{ id: 'treino-1', conquistada: true }]
    mocks.perfil = { ...PERFIL, medalhasVistas: ['treino-1'] }
    montar()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('aviso do escudo', () => {
  it('aparece uma vez só', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-10T12:00:00'))
    const sessoes: Sessao[] = []
    for (let s = 0; s < 8; s++)
      for (let d = 0; d < 3; d++) {
        const data = somarDias('2026-10-05', s * 7 + d)
        sessoes.push({
          id: `s${s}-${d}`,
          data,
          treinoId: null,
          nomeTreino: 'A',
          tipo: 'completa',
          status: 'concluida',
          inicio: `${data}T10:00:00`,
          fim: `${data}T11:00:00`,
          sensacao: null,
          notas: null,
        })
      }
    mocks.historico = { sessoes, series: [] }
    const primeiro = renderHook(() => useAvisosMotivacao())
    primeiro.unmount()
    const segundo = renderHook(() => useAvisosMotivacao())
    act(() => segundo.rerender())
    const escudo = mocks.toast.mock.calls.filter(([t]) => String(t).startsWith('Seu escudo'))
    expect(escudo).toHaveLength(1)
    expect(escudo[0][0]).toBe('Seu escudo salvou a sequência de 8 semanas')
  })
})
