import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { atualizarSaude, conectarSaude, desconectarSaude } from '@/app/useSaude'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { simularSaude, type SaudePlugin } from '@/nativo/saude'
import { useSaude } from '@/store/saude'
import { useUi } from '@/store/ui'
import type { Perfil } from '@/tipos'

const perfil = { id: 'perfil', nome: 'Dani', criadoEm: '2026-12-01T10:00:00.000Z' } as Perfil

function plugin(): { [K in keyof SaudePlugin]: ReturnType<typeof vi.fn> } {
  return {
    disponibilidade: vi.fn(async () => ({ estado: 'disponivel' })),
    temPermissao: vi.fn(async () => ({ peso: true, passos: true })),
    pedirPermissao: vi.fn(async () => ({ peso: true, passos: true })),
    lerPesos: vi.fn(async () => ({
      pesos: [{ id: 'a', quando: new Date().toISOString(), kg: 80 }],
    })),
    lerPassosPorDia: vi.fn(async () => ({ passos: [{ data: '2026-12-09', total: 6240 }] })),
    abrirInstalacao: vi.fn(async () => undefined),
    abrirConfiguracoes: vi.fn(async () => undefined),
  }
}

let p: ReturnType<typeof plugin>

beforeEach(async () => {
  await apagarTudo()
  await db.perfil.put(perfil)
  p = plugin()
  simularSaude(p as unknown as SaudePlugin)
  useUi.setState({ saudeLigada: false, saudeLidaEm: null })
})

afterEach(() => simularSaude(null))

describe('useSaude', () => {
  it('não lê nada antes de a pessoa conectar', async () => {
    await atualizarSaude()
    expect(p.lerPesos).not.toHaveBeenCalled()
    expect(await conectarSaude()).toBe(true)
    expect(await db.pesagens.count()).toBe(1)
    expect((await db.passos.toArray())[0].total).toBe(6240)
  })

  it('espera 15 minutos entre as leituras', async () => {
    await conectarSaude()
    await atualizarSaude()
    expect(p.lerPesos).toHaveBeenCalledTimes(1)
    useUi.setState({ saudeLidaEm: new Date(Date.now() - 16 * 60_000).toISOString() })
    await atualizarSaude()
    expect(p.lerPesos).toHaveBeenCalledTimes(2)
  })

  it('lê só o que foi permitido', async () => {
    p.pedirPermissao.mockResolvedValue({ peso: false, passos: true })
    await conectarSaude()
    expect(p.lerPesos).not.toHaveBeenCalled()
    expect(p.lerPassosPorDia).toHaveBeenCalledTimes(1)
  })

  it('sem permissão não conecta', async () => {
    p.pedirPermissao.mockResolvedValue({ peso: false, passos: false })
    expect(await conectarSaude()).toBe(false)
    expect(useUi.getState().saudeLigada).toBe(false)
  })

  it('permissão retirada para a leitura e mantém as pesagens', async () => {
    await conectarSaude()
    p.temPermissao.mockResolvedValue({ peso: false, passos: false })
    useUi.setState({ saudeLidaEm: null })
    await atualizarSaude()
    expect(useSaude.getState().permissao).toEqual({ peso: false, passos: false })
    expect(p.lerPesos).toHaveBeenCalledTimes(1)
    expect(await db.pesagens.count()).toBe(1)
  })

  it('desconectar apaga os passos, guarda as pesagens e abre o Health Connect', async () => {
    await conectarSaude()
    await desconectarSaude()
    expect(await db.passos.count()).toBe(0)
    expect(await db.pesagens.count()).toBe(1)
    expect(p.abrirConfiguracoes).toHaveBeenCalledTimes(1)
  })
})
