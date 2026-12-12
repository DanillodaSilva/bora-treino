import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CartaoPassos } from '@/components/shared/CartaoPassos'
import { CartaoSaude } from '@/components/shared/CartaoSaude'
import { apagarTudo } from '@/db/backup'
import { db } from '@/db/banco'
import { gravarPassos } from '@/db/saude'
import { LINKS } from '@/lib/links'
import { simularSaude, type SaudePlugin } from '@/nativo/saude'
import { useSaude } from '@/store/saude'
import { useUi } from '@/store/ui'
import manifesto from '../../android/app/src/main/AndroidManifest.xml?raw'
import textos from '../../android/app/src/main/res/values/strings.xml?raw'

const abrirInstalacao = vi.fn(async () => undefined)
const abrirConfiguracoes = vi.fn(async () => undefined)

beforeEach(async () => {
  vi.clearAllMocks()
  await apagarTudo()
  simularSaude({
    disponibilidade: async () => ({ estado: 'disponivel' }),
    temPermissao: async () => ({ peso: true, passos: true }),
    pedirPermissao: async () => ({ peso: true, passos: true }),
    lerPesos: async () => ({ pesos: [] }),
    lerPassosPorDia: async () => ({ passos: [] }),
    abrirInstalacao,
    abrirConfiguracoes,
  } satisfies SaudePlugin)
  useUi.setState({ saudeLigada: false, saudeLidaEm: null })
  useSaude.setState({
    estado: 'disponivel',
    permissao: { peso: false, passos: false },
    lendo: false,
  })
})

afterEach(() => simularSaude(null))

describe('cartão do Health Connect', () => {
  it('não aparece quando o aparelho não tem', () => {
    useSaude.setState({ estado: 'indisponivel' })
    const { container } = render(<CartaoSaude />)
    expect(container).toBeEmptyDOMElement()
  })

  it('oferece instalar', async () => {
    useSaude.setState({ estado: 'precisa_instalar' })
    render(<CartaoSaude />)
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }))
    expect(abrirInstalacao).toHaveBeenCalledTimes(1)
  })

  it('conecta e depois desconecta pelo Health Connect', async () => {
    render(<CartaoSaude />)
    await userEvent.click(screen.getByRole('button', { name: 'Conectar' }))
    expect(await screen.findByText('Conectado · peso e passos')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Desconectar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Abrir Health Connect' }))
    expect(await screen.findByRole('button', { name: 'Conectar' })).toBeInTheDocument()
    expect(abrirConfiguracoes).toHaveBeenCalledTimes(1)
  })
})

describe('cartão de passos', () => {
  it('mostra hoje e a média da semana', async () => {
    await gravarPassos(
      [
        { data: '2026-12-09', total: 6240 },
        { data: '2026-12-08', total: 760 },
      ],
      '',
    )
    render(<CartaoPassos hoje="2026-12-09" />)
    expect((await screen.findByText('passos hoje')).parentElement).toHaveTextContent(
      '6.240 passos hoje',
    )
    expect(screen.getByText('Média de 7 dias: 1.000')).toBeInTheDocument()
  })

  it('semana zerada diz que não há passos', async () => {
    await db.passos.put({ data: '2026-12-09', total: 0, lidoEm: '' })
    render(<CartaoPassos hoje="2026-12-09" />)
    expect(await screen.findByText('Sem passos registrados')).toBeInTheDocument()
  })
})

describe('privacidade no Android', () => {
  it('a tela de motivo abre a mesma política do app', () => {
    expect(textos).toContain(`>${LINKS.privacidade}</string>`)
  })

  it('o manifesto só pede para ler peso e passos', () => {
    expect([...manifesto.matchAll(/permission\.health\.(\w+)/g)].map((m) => m[1])).toEqual([
      'READ_WEIGHT',
      'READ_STEPS',
    ])
  })
})
