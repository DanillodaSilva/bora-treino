import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'

export interface InicioSessaoRapida {
  treinoId: string | null
  nomeTreino: string
  academiaId?: string | null
}

export interface EntradaRapida {
  id: string
  criadoEm: string
  data: string
  sessaoId: string
  iniciarSessao: InicioSessaoRapida | null
  exercicioId: string | null
  chave: string
  nomeExercicio: string
  ordemExercicio: number
  ordemSerie: number
  cargaKg: number
  unidade?: 'kg' | 'placa' | 'corpo'
  reps: number
  segundos?: number | null
  trocaDe?: { chave: string; ordemExercicio: number }
}

export interface EstadoRegistroRapido {
  ligado: boolean
  sobreposicao: boolean
}

export interface RegistroRapidoPlugin {
  publicar(opcoes: { retrato: string }): Promise<void>
  lerPendentes(): Promise<{ pendentes: EntradaRapida[] }>
  confirmar(opcoes: { ids: string[] }): Promise<void>
  definirLigado(opcoes: { ligado: boolean }): Promise<void>
  estado(): Promise<EstadoRegistroRapido>
  abrirSobreposicao(): Promise<void>
  abrirInfoApp(): Promise<void>
  testarPopup(): Promise<void>
  addListener(evento: 'pendentesAtualizados', ouvinte: () => void): Promise<PluginListenerHandle>
}

export function simulandoRegistroRapido(): boolean {
  if (Capacitor.isNativePlatform() || typeof location === 'undefined') return false
  const local = ['localhost', '127.0.0.1'].includes(location.hostname)
  return local && new URLSearchParams(location.search).has('simularFila')
}

const vazio: RegistroRapidoPlugin = {
  publicar: async () => undefined,
  lerPendentes: async () => ({ pendentes: [] }),
  confirmar: async () => undefined,
  definirLigado: async () => undefined,
  estado: async () => ({ ligado: false, sobreposicao: simulandoRegistroRapido() }),
  abrirSobreposicao: async () => undefined,
  abrirInfoApp: async () => undefined,
  testarPopup: async () => undefined,
  addListener: async () => ({ remove: async () => undefined }),
}

export const registroRapidoDisponivel = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

const nativo = registerPlugin<RegistroRapidoPlugin>('RegistroRapido')

export const registroRapido = (): RegistroRapidoPlugin =>
  registroRapidoDisponivel() ? nativo : vazio
