import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Toaster } from 'sonner'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FolhaMandarFicha } from '@/components/fichas/FolhaMandarFicha'
import { apagarTudo } from '@/db/backup'
import { salvarFichaCompleta } from '@/db/repositorios'
import { FICHA_EXEMPLO } from '@/importacao/exemplo'
import { montarFicha } from '@/importacao/tipos'
import { simularFichas } from '@/nuvem/fichas'
import { FichasFalsas } from '@/nuvem/fichasFalsas'

const copiado = vi.hoisted(() => vi.fn())
vi.mock('@/nativo/compartilhar', () => ({
  copiarTexto: async (t: string) => {
    copiado(t)
    return true
  },
  compartilharTexto: async (t: string) => {
    copiado(t)
    return 'copiado'
  },
}))

let nuvem: FichasFalsas

describe('Mandar ficha', () => {
  beforeEach(async () => {
    await apagarTudo()
    copiado.mockClear()
    nuvem = new FichasFalsas()
    simularFichas(nuvem)
  })
  afterEach(() => simularFichas(null))

  async function abrir() {
    const { ficha, treinos, exercicios } = montarFicha(FICHA_EXEMPLO, 'exemplo', '2026-12-07')
    await salvarFichaCompleta({ ...ficha, nome: 'Ficha da Ana' }, treinos, exercicios)
    render(
      <>
        <FolhaMandarFicha ficha={{ id: ficha.id, nome: 'Ficha da Ana' }} aoFechar={() => {}} />
        <Toaster />
      </>,
    )
    return userEvent.setup()
  }

  it('cria o link com o nome escolhido, copia, compartilha e apaga', async () => {
    const u = await abrir()
    const campo = screen.getByRole('textbox', { name: 'Nome que vai aparecer' })
    expect(campo).toHaveValue('Ficha da Ana')
    await u.clear(campo)
    expect(screen.getByRole('button', { name: 'Criar link' })).toBeDisabled()
    await u.type(campo, 'Treino ABC')
    await u.click(screen.getByRole('button', { name: 'Criar link' }))

    expect(await screen.findByText('ABCD-2345')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'QR com o link da ficha' })).toBeInTheDocument()
    expect(screen.getByText('Vale por 30 dias')).toBeInTheDocument()
    const enviada = nuvem.enviadas.get('ABCD2345')
    expect(enviada).toMatchObject({ v: 1, nome: 'Treino ABC' })
    expect(JSON.stringify(enviada)).not.toMatch(/Ana|carga|observac/i)

    await u.click(screen.getByRole('button', { name: 'Copiar' }))
    expect(copiado).toHaveBeenLastCalledWith('ABCD2345')
    await u.click(screen.getByRole('button', { name: 'Compartilhar' }))
    expect(copiado).toHaveBeenLastCalledWith(
      'Essa é a minha ficha no Bora: https://bora-app-treino.vercel.app/ficha#ABCD2345',
    )

    await u.click(screen.getByRole('button', { name: 'Apagar link' }))
    await waitFor(() => expect(nuvem.enviadas.size).toBe(0))
    expect(await screen.findByRole('button', { name: 'Criar link' })).toBeInTheDocument()
  })

  it('avisa quando está sem internet', async () => {
    nuvem.offline = true
    const u = await abrir()
    await u.click(screen.getByRole('button', { name: 'Criar link' }))
    expect(
      await screen.findByText('Sem internet. Tente de novo quando conectar.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar link' })).toBeEnabled()
  })
})
