import { Capacitor, registerPlugin } from '@capacitor/core'

interface TelaPlugin {
  leitorDeTela(): Promise<{ ligado: boolean }>
  manterLigada(opcoes: { ligada: boolean }): Promise<void>
  abrirConfiguracoes(): Promise<void>
}

const nativo = registerPlugin<TelaPlugin>('Tela')

export async function leitorDeTelaLigado(): Promise<boolean> {
  if (Capacitor.getPlatform() !== 'android') return false
  return nativo.leitorDeTela().then(
    (r) => r.ligado,
    () => false,
  )
}

export async function manterTelaLigada(ligada: boolean): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return
  await nativo.manterLigada({ ligada }).catch(() => undefined)
}

export async function abrirConfiguracoesDoApp(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android') return
  await nativo.abrirConfiguracoes().catch(() => undefined)
}
