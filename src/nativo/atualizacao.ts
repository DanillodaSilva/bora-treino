import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import type { VersaoInstalada } from '@/dominio/atualizacao'

export interface AtualizacaoPlugin {
  consultar(): Promise<{
    ligada: boolean
    sdk: number
    instalada: VersaoInstalada
    publicada: string | null
  }>
  baixar(): Promise<void>
  cancelar(): Promise<void>
  podeInstalar(): Promise<{ pode: boolean }>
  abrirPermissao(): Promise<void>
  instalar(): Promise<void>
  addListener(
    evento: 'progresso',
    ouvinte: (dados: { porcento: number }) => void,
  ): Promise<PluginListenerHandle>
}

const nativo = registerPlugin<AtualizacaoPlugin>('Atualizacao')

let substituto: AtualizacaoPlugin | null = null

export function simularAtualizacao(plugin: AtualizacaoPlugin | null): void {
  substituto = plugin
}

export function atualizacaoNativa(): AtualizacaoPlugin | null {
  if (substituto) return substituto
  return Capacitor.getPlatform() === 'android' ? nativo : null
}
