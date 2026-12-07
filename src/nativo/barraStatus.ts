import { Capacitor } from '@capacitor/core'
import { StatusBar, Style } from '@capacitor/status-bar'

export function corDeFundo(doc: Document = document): string {
  return getComputedStyle(doc.documentElement).getPropertyValue('--background').trim()
}

export function aplicarBarraStatus(escuro: boolean): void {
  if (!Capacitor.isNativePlatform()) return
  const cor = corDeFundo()
  void StatusBar.setStyle({ style: escuro ? Style.Dark : Style.Light }).catch(() => undefined)
  if (/^#[0-9a-f]{6}$/i.test(cor))
    void StatusBar.setBackgroundColor({ color: cor }).catch(() => undefined)
}
