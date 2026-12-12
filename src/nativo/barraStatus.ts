import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

export function corDeFundo(doc: Document = document): string {
  return getComputedStyle(doc.documentElement).getPropertyValue('--background').trim()
}

export function barraStatusLaranja(): () => void {
  if (!Capacitor.isNativePlatform()) return () => undefined
  const raiz = document.documentElement
  const cor = getComputedStyle(raiz).getPropertyValue('--p-laranja-500').trim()
  void StatusBar.setStyle({ style: Style.Light }).catch(() => undefined)
  void StatusBar.setBackgroundColor({ color: cor }).catch(() => undefined)
  return () => aplicarBarraStatus(raiz.classList.contains('dark'))
}

export function aplicarBarraStatus(escuro: boolean): void {
  if (!Capacitor.isNativePlatform()) return
  const cor = corDeFundo()
  void StatusBar.setStyle({ style: escuro ? Style.Dark : Style.Light }).catch(() => undefined)
  if (/^#[0-9a-f]{6}$/i.test(cor))
    void StatusBar.setBackgroundColor({ color: cor }).catch(() => undefined)
}
