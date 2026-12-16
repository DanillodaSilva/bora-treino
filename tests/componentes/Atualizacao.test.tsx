import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAvisoDeAtualizacao } from '@/app/useAtualizacao'
import { CartaoAtualizacao } from '@/components/atualizacao/CartaoAtualizacao'
import { FolhaAtualizacao } from '@/components/atualizacao/FolhaAtualizacao'
import { db } from '@/db/banco'
import { hojeISO } from '@/dominio/datas'
import { VERSAO } from '@/lib/versao'
import { simularAtualizacao, type AtualizacaoPlugin } from '@/nativo/atualizacao'
import { VERSAO_FALSA } from '@/nativo/atualizacaoFalsa'
import { buscarSePrecisar, useAtualizacao } from '@/store/atualizacao'
import { useUi } from '@/store/ui'

vi.mock('@/components/capi/Capi', () => ({ Capi: () => null }))
const medalhas = vi.hoisted(() => ({ novas: [] as string[] }))
vi.mock('@/app/useMissoes', () => ({
  useMedalhasNovas: () => medalhas.novas,
  useVisualCapi: () => ({ estagio: 0, nome: 'Capi', itens: {} }),
}))
const nuvem = vi.hoisted(() => ({ sincronizar: vi.fn(async () => null) }))
vi.mock('@/nuvem/motor', () => ({ sincronizarAgora: nuvem.sincronizar }))

const falha = (code: string) => Object.assign(new Error(code), { code })
const ordem: string[] = []
let pode = true
let codigoInstalado = 17
let plugin: { [K in keyof AtualizacaoPlugin]: ReturnType<typeof vi.fn> }

function montarPlugin() {
  return {
    consultar: vi.fn(async () => ({
      ligada: true,
      sdk: 34,
      instalada: { versao: VERSAO, versionCode: codigoInstalado },
      publicada: JSON.stringify(VERSAO_FALSA),
    })),
    baixar: vi.fn(async () => void ordem.push('baixar')),
    cancelar: vi.fn(async () => undefined),
    podeInstalar: vi.fn(async () => ({ pode })),
    abrirPermissao: vi.fn(async () => undefined),
    instalar: vi.fn(async () => void ordem.push('instalar')),
    addListener: vi.fn(async () => ({ remove: async () => undefined })),
  }
}

function Aviso() {
  useAvisoDeAtualizacao()
  return <FolhaAtualizacao />
}

const abrirApp = (rota = '/') =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <Aviso />
    </MemoryRouter>,
  )

const folha = () => screen.queryByRole('dialog', { name: 'Tem versão nova do Bora' })

const emAndamento = {
  id: 's1',
  data: hojeISO(),
  treinoId: null,
  nomeTreino: 'A',
  tipo: 'completa' as const,
  status: 'em_andamento' as const,
  inicio: '2026-12-16T10:00:00',
  fim: null,
  sensacao: null,
  notas: null,
}

beforeEach(async () => {
  await db.sessoes.clear()
  ordem.length = 0
  pode = true
  codigoInstalado = 17
  medalhas.novas = []
  nuvem.sincronizar.mockReset().mockImplementation(async () => {
    ordem.push('sincronizar')
    return null
  })
  plugin = montarPlugin()
  simularAtualizacao(plugin as unknown as AtualizacaoPlugin)
  useUi.setState({
    consultaAtualizacao: null,
    atualizacaoAvisadaEm: null,
    retomarAtualizacao: false,
  })
  useAtualizacao.setState({ aberta: false, passo: 'novidades', busca: 'parada', porcento: 0 })
})

describe('aviso de versão nova', () => {
  it('aparece na abertura, e "Agora não" só volta amanhã', async () => {
    await buscarSePrecisar()
    const { unmount } = abrirApp()
    expect(await screen.findByText('Versão 2.2.0 · 8 MB')).toBeInTheDocument()
    expect(screen.getByText('Cargas separadas por academia')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Agora não' }))
    expect(useUi.getState().atualizacaoAvisadaEm).toBe(hojeISO())
    unmount()
    abrirApp()
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
    expect(useAtualizacao.getState().aberta).toBe(false)
    act(() => useUi.setState({ atualizacaoAvisadaEm: '2020-01-01' }))
    await waitFor(() => expect(folha()).toBeInTheDocument())
  })

  it('espera o treino em andamento e a medalha nova', async () => {
    await db.sessoes.add(emAndamento)
    await buscarSePrecisar()
    abrirApp()
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
    expect(folha()).not.toBeInTheDocument()
    await act(async () => void (await db.sessoes.update('s1', { status: 'concluida' })))
    await waitFor(() => expect(folha()).toBeInTheDocument())
  })

  it('não aparece junto da comemoração de medalha', async () => {
    medalhas.novas = ['primeira']
    await buscarSePrecisar()
    abrirApp()
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))))
    expect(folha()).not.toBeInTheDocument()
  })

  it('volta uma vez se o Android fechou o app ao liberar a permissão', async () => {
    await buscarSePrecisar()
    useUi.setState({ atualizacaoAvisadaEm: hojeISO(), retomarAtualizacao: true })
    abrirApp()
    await waitFor(() => expect(folha()).toBeInTheDocument())
    expect(useUi.getState().retomarAtualizacao).toBe(false)
  })

  it('sem internet fica quieto e consulta de novo na próxima abertura', async () => {
    plugin.consultar.mockRejectedValueOnce(falha('sem-internet'))
    await buscarSePrecisar()
    expect(useUi.getState().consultaAtualizacao).toBeNull()
    await buscarSePrecisar()
    await buscarSePrecisar()
    expect(plugin.consultar).toHaveBeenCalledTimes(2)
  })
})

describe('atualizar', () => {
  beforeEach(async () => {
    await buscarSePrecisar()
    useAtualizacao.getState().abrir()
  })

  it('baixa, sincroniza e só depois abre o instalador', async () => {
    await useAtualizacao.getState().atualizar()
    expect(ordem).toEqual(['baixar', 'sincronizar', 'instalar'])
  })

  it('instala mesmo se a nuvem falhar', async () => {
    nuvem.sincronizar.mockRejectedValueOnce(new Error('sem rede'))
    await useAtualizacao.getState().atualizar()
    expect(ordem).toEqual(['baixar', 'instalar'])
  })

  it('pede a permissão uma vez e continua sozinho na volta', async () => {
    pode = false
    render(<FolhaAtualizacao />)
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Abrir configurações' }))
    expect(plugin.abrirPermissao).toHaveBeenCalled()
    expect(useUi.getState().retomarAtualizacao).toBe(true)
    await act(() => useAtualizacao.getState().voltouAoApp())
    expect(plugin.baixar).not.toHaveBeenCalled()
    pode = true
    await act(() => useAtualizacao.getState().voltouAoApp())
    expect(plugin.instalar).toHaveBeenCalled()
  })

  it.each([
    ['arquivo-invalido', 'O arquivo veio com problema. Tente de novo.'],
    ['sem-espaco', 'Falta espaço no celular para baixar a atualização.'],
  ])('mostra o erro %s e não instala', async (codigo, texto) => {
    plugin.baixar.mockRejectedValueOnce(falha(codigo))
    render(<FolhaAtualizacao />)
    await act(() => useAtualizacao.getState().atualizar())
    expect(screen.getByRole('alert')).toHaveTextContent(texto)
    expect(plugin.instalar).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  it('cancelar volta para as novidades', async () => {
    let derrubar: (e: Error) => void = () => undefined
    plugin.baixar.mockImplementationOnce(() => new Promise((_, rejeita) => (derrubar = rejeita)))
    plugin.cancelar.mockImplementationOnce(async () => derrubar(falha('cancelado')))
    render(<FolhaAtualizacao />)
    await userEvent.click(screen.getByRole('button', { name: 'Atualizar agora' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))
    expect(await screen.findByRole('button', { name: 'Atualizar agora' })).toBeInTheDocument()
    expect(plugin.instalar).not.toHaveBeenCalled()
  })
})

describe('cartão do Perfil', () => {
  it('passa de não consultou para tem versão nova', async () => {
    render(<CartaoAtualizacao />)
    expect(screen.getByRole('status')).toHaveTextContent(`Versão ${VERSAO}`)
    await userEvent.click(screen.getByRole('button', { name: 'Buscar atualização' }))
    expect(await screen.findByText('Versão 2.2.0 disponível')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Atualizar agora' })).toBeEnabled()
  })

  it('diz quando está com a mais nova', async () => {
    codigoInstalado = 99
    await buscarSePrecisar()
    render(<CartaoAtualizacao />)
    expect(screen.getByText(`Versão ${VERSAO} · Você está com a mais nova`)).toBeInTheDocument()
  })

  it('sem internet oferece tentar de novo', async () => {
    plugin.consultar.mockRejectedValueOnce(falha('sem-internet'))
    await buscarSePrecisar()
    render(<CartaoAtualizacao />)
    expect(screen.getByText('Não deu para conferir agora.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeEnabled()
  })

  it('fica desligado durante o treino', async () => {
    await db.sessoes.add(emAndamento)
    await buscarSePrecisar()
    render(<CartaoAtualizacao />)
    expect(await screen.findByText('Termine o treino para atualizar.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Atualizar agora' })).toBeDisabled()
  })

  it('some no navegador e na versão de depuração', async () => {
    plugin.consultar.mockResolvedValueOnce({
      ligada: false,
      sdk: 34,
      instalada: { versao: VERSAO, versionCode: 17 },
      publicada: null,
    })
    await buscarSePrecisar()
    const { container, unmount } = render(<CartaoAtualizacao />)
    expect(container).toBeEmptyDOMElement()
    unmount()
    simularAtualizacao(null)
    expect(render(<CartaoAtualizacao />).container).toBeEmptyDOMElement()
  })
})
