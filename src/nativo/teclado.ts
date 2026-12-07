import { Capacitor } from '@capacitor/core'
import { Keyboard } from '@capacitor/keyboard'
import { useEffect } from 'react'
import { useUi } from '@/store/ui'

export function useTecladoNativo(): void {
  const definir = useUi((s) => s.definirTeclado)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ouvintes = [
      Keyboard.addListener('keyboardWillShow', () => definir(true)),
      Keyboard.addListener('keyboardDidShow', () => {
        const foco = document.activeElement
        if (foco instanceof HTMLElement)
          foco.scrollIntoView({ block: 'center', behavior: 'smooth' })
      }),
      Keyboard.addListener('keyboardWillHide', () => definir(false)),
    ]
    return () => {
      for (const o of ouvintes) void o.then((x) => x.remove())
    }
  }, [definir])
}
