import { afterEach, describe, expect, it, vi } from 'vitest'
import { criarAgendador, esperaAposErro } from '@/nuvem/agendador'

afterEach(() => {
  vi.useRealTimers()
})

describe('agendador da sincronização', () => {
  it('tenta de novo depois de 30 s, 2 min, 5 min e então a cada 5 min', () => {
    expect([0, 1, 2, 3, 7].map(esperaAposErro)).toEqual([
      30_000, 120_000, 300_000, 300_000, 300_000,
    ])
  })

  it('espera 10 s depois da última alteração antes de rodar', async () => {
    vi.useFakeTimers()
    const executar = vi.fn().mockResolvedValue({ ok: true })
    const agendador = criarAgendador(executar)
    agendador.iniciar()
    agendador.alterou()
    await vi.advanceTimersByTimeAsync(6_000)
    agendador.alterou()
    await vi.advanceTimersByTimeAsync(9_000)
    expect(executar).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1_000)
    expect(executar).toHaveBeenCalledTimes(1)
    agendador.parar()
  })

  it('depois de um erro de rede, tenta de novo em 30 s', async () => {
    vi.useFakeTimers()
    const executar = vi.fn().mockResolvedValueOnce({ ok: false }).mockResolvedValue({ ok: true })
    const agendador = criarAgendador(executar, { intervaloMs: 10_000_000 })
    agendador.iniciar()
    await agendador.agora()
    await vi.advanceTimersByTimeAsync(29_000)
    expect(executar).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1_000)
    expect(executar).toHaveBeenCalledTimes(2)
    agendador.parar()
  })
})
