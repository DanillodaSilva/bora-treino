import { create } from 'zustand'
import { hojeISO } from '@/dominio/datas'
import { lerPublicada, precisaConsultar } from '@/dominio/atualizacao'
import { VERSAO } from '@/lib/versao'
import { atualizacaoNativa } from '@/nativo/atualizacao'
import { sincronizarAgora } from '@/nuvem/motor'
import { useUi } from './ui'

export const ESPERA_SINCRONIZAR_MS = 10_000

export type PassoAtualizacao = 'novidades' | 'permissao' | 'baixando' | 'conferindo' | 'erro'

interface EstadoAtualizacao {
  busca: 'parada' | 'buscando' | 'sem-internet'
  aberta: boolean
  passo: PassoAtualizacao
  porcento: number
  erro: string
  buscar: () => Promise<void>
  abrir: () => void
  fechar: () => void
  atualizar: () => Promise<void>
  cancelar: () => void
  abrirPermissao: () => Promise<void>
  voltouAoApp: () => Promise<void>
}

const ERROS: Record<string, string> = {
  'sem-internet': 'A internet caiu. Tente de novo.',
  caiu: 'A internet caiu. Tente de novo.',
  'sem-espaco': 'Falta espaço no celular para baixar a atualização.',
  'arquivo-invalido': 'O arquivo veio com problema. Tente de novo.',
}

const codigoDe = (erro: unknown) => String((erro as { code?: unknown } | null)?.code ?? '')

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))

export async function buscarSePrecisar(): Promise<void> {
  const { consultaAtualizacao } = useUi.getState()
  if (atualizacaoNativa() && precisaConsultar(consultaAtualizacao, hojeISO(), VERSAO)) {
    await useAtualizacao.getState().buscar()
  }
}

export const useAtualizacao = create<EstadoAtualizacao>()((set, get) => ({
  busca: 'parada',
  aberta: false,
  passo: 'novidades',
  porcento: 0,
  erro: '',

  buscar: async () => {
    const plugin = atualizacaoNativa()
    if (!plugin || get().busca === 'buscando') return
    set({ busca: 'buscando' })
    try {
      const { ligada, sdk, instalada, publicada } = await plugin.consultar()
      const consulta = {
        dia: hojeISO(),
        ligada,
        sdk,
        instalada,
        publicada: lerPublicada(publicada),
      }
      useUi.setState({ consultaAtualizacao: consulta })
      set({ busca: 'parada' })
    } catch {
      set({ busca: 'sem-internet' })
    }
  },

  abrir: () => set({ aberta: true, passo: 'novidades', porcento: 0 }),

  fechar: () => {
    if (get().passo === 'baixando') get().cancelar()
    set({ aberta: false })
  },

  atualizar: async () => {
    const plugin = atualizacaoNativa()
    const { passo } = get()
    if (!plugin || passo === 'baixando' || passo === 'conferindo') return
    try {
      const { pode } = await plugin.podeInstalar()
      if (!pode) {
        set({ aberta: true, passo: 'permissao' })
        return
      }
      set({ aberta: true, passo: 'baixando', porcento: 0 })
      const ouvinte = await plugin.addListener('progresso', ({ porcento }) => set({ porcento }))
      await plugin.baixar().finally(() => ouvinte.remove())
      set({ passo: 'conferindo' })
      await Promise.race([sincronizarAgora().catch(() => null), espera(ESPERA_SINCRONIZAR_MS)])
      await plugin.instalar()
      set({ aberta: false, passo: 'novidades' })
    } catch (e) {
      const codigo = codigoDe(e)
      if (codigo === 'cancelado') set({ passo: 'novidades' })
      else set({ passo: 'erro', erro: ERROS[codigo] ?? 'Não deu para atualizar agora.' })
    }
  },

  cancelar: () => void atualizacaoNativa()?.cancelar(),

  abrirPermissao: async () => {
    useUi.setState({ retomarAtualizacao: true })
    await atualizacaoNativa()?.abrirPermissao()
  },

  voltouAoApp: async () => {
    const plugin = atualizacaoNativa()
    const { aberta, passo, atualizar } = get()
    if (!plugin || !aberta || passo !== 'permissao') return
    useUi.setState({ retomarAtualizacao: false })
    if ((await plugin.podeInstalar()).pode) await atualizar()
  },
}))
