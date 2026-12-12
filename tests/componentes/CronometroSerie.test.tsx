import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useLiveQuery } from 'dexie-react-hooks'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LinhaSerie } from '@/components/shared/LinhaSerie'
import { db } from '@/db/banco'
import { atualizarSerie } from '@/db/repositorios'
import { manterTelaLigada } from '@/nativo/tela'
import { vibrar } from '@/nativo/vibrar'
import { useCronometroSerie } from '@/store/cronometroSerie'
import type { Serie } from '@/tipos'

vi.mock('@/nativo/vibrar', () => ({
  vibrar: { serie: vi.fn(), sucesso: vi.fn(), fimDescanso: vi.fn() },
}))
vi.mock('@/nativo/tela', () => ({ manterTelaLigada: vi.fn(() => Promise.resolve()) }))

const prancha: Serie = {
  id: 's1',
  sessaoId: 'sessao',
  exercicioId: null,
  nomeExercicio: 'Prancha',
  chave: 'prancha',
  grupo: 'abdomen',
  ordemExercicio: 0,
  ordem: 0,
  cargaKg: null,
  reps: null,
  segundos: 30,
  feita: false,
  feitaEm: null,
}

function Tela({ aoMarcada }: { aoMarcada: (feita: boolean, segundos?: number) => void }) {
  const serie = useLiveQuery(() => db.series.get('s1'))
  if (!serie) return null
  return (
    <LinhaSerie
      serie={serie}
      numero={1}
      incrementoKg={2.5}
      alvoSeg={45}
      aberta={false}
      aoAlternar={vi.fn()}
      aoMudar={(p) => void atualizarSerie('s1', p)}
      aoMarcada={aoMarcada}
      aoIniciarTempo={() => useCronometroSerie.getState().iniciar('s1')}
      aoApagar={vi.fn()}
    />
  )
}

async function iniciar() {
  const aoMarcada = vi.fn()
  const tela = render(<Tela aoMarcada={aoMarcada} />)
  const play = { name: 'Cronometrar série 1, alvo de 45 segundos' }
  fireEvent.click(await screen.findByRole('button', play))
  await passar(0)
  return { aoMarcada, ...tela }
}

const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

describe('cronômetro da série', () => {
  beforeEach(async () => {
    vi.clearAllMocks()
    Element.prototype.scrollIntoView = vi.fn()
    useCronometroSerie.getState().encerrar()
    await db.series.clear()
    await db.series.add(prancha)
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
  })
  afterEach(() => vi.useRealTimers())

  it('conta 3, 2, 1 com uma vibração em cada número e só então libera o Parar', async () => {
    await iniciar()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parar' })).toBeDisabled()
    for (let i = 0; i < 3; i++) await passar(1000)
    expect(vibrar.serie).toHaveBeenCalledTimes(3)
    expect(screen.getByText('0 s')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Parar' })).toBeEnabled()
    expect(manterTelaLigada).toHaveBeenLastCalledWith(true)
  })

  it('parar grava os segundos para baixo, marca a série e avisa', async () => {
    const { aoMarcada } = await iniciar()
    await passar(3000 + 41_900)
    fireEvent.click(screen.getByRole('button', { name: 'Parar' }))
    await waitFor(() => expect(aoMarcada).toHaveBeenCalledWith(true, 41))
    expect(await db.series.get('s1')).toMatchObject({ segundos: 41, feita: true })
    expect(await screen.findByText('Série gravada: 41 segundos')).toBeInTheDocument()
    expect(manterTelaLigada).toHaveBeenLastCalledWith(false)
  })

  it('cancelar não grava nada', async () => {
    const { aoMarcada } = await iniciar()
    await passar(20_000)
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await passar(1000)
    expect(aoMarcada).not.toHaveBeenCalled()
    expect(await db.series.get('s1')).toMatchObject(prancha)
    expect(manterTelaLigada).toHaveBeenLastCalledWith(false)
  })

  it('no alvo vibra uma vez e o tempo continua subindo', async () => {
    await iniciar()
    await passar(3000 + 45_000)
    expect(vibrar.fimDescanso).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Alvo atingido: 45 segundos')).toBeInTheDocument()
    await passar(30_000)
    expect(vibrar.fimDescanso).toHaveBeenCalledTimes(1)
    expect(screen.getByText('1:15')).toBeInTheDocument()
  })

  it('segue pela hora de início ao sair e voltar, e para sozinho em 600 s', async () => {
    const { unmount } = await iniciar()
    await passar(13_000)
    unmount()
    expect(manterTelaLigada).toHaveBeenLastCalledWith(false)
    vi.setSystemTime(Date.now() + 60_000)
    const aoMarcada = vi.fn()
    render(<Tela aoMarcada={aoMarcada} />)
    expect(await screen.findByText('1:10')).toBeInTheDocument()
    vi.setSystemTime(Date.now() + 900_000)
    await passar(100)
    await waitFor(() => expect(aoMarcada).toHaveBeenCalledWith(true, 600))
    expect((await db.series.get('s1'))?.segundos).toBe(600)
  })
})
