import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(texto)
    return true
  } catch {
    return false
  }
}

export async function compartilharTexto(
  texto: string,
  titulo = 'Mandar convite',
): Promise<'compartilhado' | 'copiado'> {
  if (Capacitor.isNativePlatform()) {
    try {
      await Share.share({ text: texto, dialogTitle: titulo })
    } catch (e) {
      if (!/cancel/i.test(e instanceof Error ? e.message : String(e))) throw e
    }
    return 'compartilhado'
  }
  if (!(await copiarTexto(texto))) throw new Error('Sem acesso à área de transferência.')
  return 'copiado'
}
