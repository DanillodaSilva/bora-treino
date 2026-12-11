import { registerPlugin } from '@capacitor/core'
import { notificacoesNativas } from './notificacoes'

export interface WidgetPlugin {
  publicar(opcoes: { dados: string }): Promise<void>
  limpar(): Promise<void>
}

const vazio: WidgetPlugin = {
  publicar: async () => undefined,
  limpar: async () => undefined,
}

const nativo = registerPlugin<WidgetPlugin>('Widget')

export const widgetNativo = (): WidgetPlugin => (notificacoesNativas() ? nativo : vazio)
