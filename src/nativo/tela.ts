import { Capacitor, registerPlugin } from '@capacitor/core'

const nativo = registerPlugin<{ leitorDeTela(): Promise<{ ligado: boolean }> }>('Tela')

export async function leitorDeTelaLigado(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') return false
  return nativo.leitorDeTela().then(
    (r) => r.ligado,
    () => false,
  )
}
