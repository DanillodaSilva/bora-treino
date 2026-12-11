import { registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import { notificacoesNativas } from './notificacoes'

export interface OpcoesDescanso {
  fimEm: number
  titulo: string
  texto: string
  fimTitulo: string
  fimTexto: string
  sessaoId: string
}

export interface DescansoPlugin {
  mostrar(opcoes: OpcoesDescanso): Promise<void>
  atualizar(opcoes: { fimEm: number }): Promise<void>
  encerrar(): Promise<void>
  estado(): Promise<{ fimEm: number | null }>
  abrirConfiguracoes(): Promise<void>
  addListener(
    evento: 'acao',
    ouvinte: (e: { tipo: 'somar30' | 'pular' }) => void,
  ): Promise<PluginListenerHandle>
}

const vazio: DescansoPlugin = {
  mostrar: async () => undefined,
  atualizar: async () => undefined,
  encerrar: async () => undefined,
  estado: async () => ({ fimEm: null }),
  abrirConfiguracoes: async () => undefined,
  addListener: async () => ({ remove: async () => undefined }),
}

const nativo = registerPlugin<DescansoPlugin>('Descanso')

export const descansoNativo = (): DescansoPlugin => (notificacoesNativas() ? nativo : vazio)

export const abrirConfiguracoesDeNotificacao = (): Promise<void> =>
  descansoNativo().abrirConfiguracoes()
