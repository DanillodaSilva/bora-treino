import { Capacitor, registerPlugin } from '@capacitor/core'
import type { PesoLido } from '@/dominio/saude'

export type EstadoSaude = 'disponivel' | 'precisa_instalar' | 'indisponivel'

export interface PermissaoSaude {
  peso: boolean
  passos: boolean
}

export interface SaudePlugin {
  disponibilidade(): Promise<{ estado: EstadoSaude }>
  temPermissao(): Promise<PermissaoSaude>
  pedirPermissao(): Promise<PermissaoSaude>
  lerPesos(opcoes: { desde: string; ate: string }): Promise<{ pesos: PesoLido[] }>
  lerPassosPorDia(opcoes: {
    desde: string
    ate: string
  }): Promise<{ passos: { data: string; total: number }[] }>
  abrirInstalacao(): Promise<void>
  abrirConfiguracoes(): Promise<void>
}

const vazio: SaudePlugin = {
  disponibilidade: async () => ({ estado: 'indisponivel' }),
  temPermissao: async () => ({ peso: false, passos: false }),
  pedirPermissao: async () => ({ peso: false, passos: false }),
  lerPesos: async () => ({ pesos: [] }),
  lerPassosPorDia: async () => ({ passos: [] }),
  abrirInstalacao: async () => undefined,
  abrirConfiguracoes: async () => undefined,
}

const nativo = registerPlugin<SaudePlugin>('Saude')

let substituto: SaudePlugin | null = null

export function simularSaude(plugin: SaudePlugin | null): void {
  substituto = plugin
}

export function saude(): SaudePlugin {
  if (substituto) return substituto
  return Capacitor.getPlatform() === 'android' ? nativo : vazio
}
