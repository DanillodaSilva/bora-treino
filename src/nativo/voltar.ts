import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

type Interceptador = () => boolean

const interceptadores: Interceptador[] = []

export const RAIZES = ['/', '/calendario', '/progresso', '/amigos', '/perfil', '/abertura']

export function useInterceptarVoltar(acao: Interceptador): void {
  const ref = useRef(acao)
  useEffect(() => {
    ref.current = acao
  })
  useEffect(() => {
    const fn: Interceptador = () => ref.current()
    interceptadores.push(fn)
    return () => {
      const i = interceptadores.lastIndexOf(fn)
      if (i >= 0) interceptadores.splice(i, 1)
    }
  }, [])
}

export function fecharSobreposicao(doc: Document = document): boolean {
  const abertos = doc.querySelectorAll<HTMLElement>(
    '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
  )
  const topo = abertos[abertos.length - 1]
  if (!topo) return false
  topo.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
  )
  return true
}

export function decidirVoltar(
  caminho: string,
  doc: Document = document,
): 'sobreposicao' | 'interceptado' | 'minimizar' | 'voltar' {
  if (fecharSobreposicao(doc)) return 'sobreposicao'
  for (let i = interceptadores.length - 1; i >= 0; i--) {
    if (interceptadores[i]()) return 'interceptado'
  }
  return RAIZES.includes(caminho) ? 'minimizar' : 'voltar'
}

export function useVoltarAndroid(): void {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const caminho = useRef(pathname)
  useEffect(() => {
    caminho.current = pathname
  }, [pathname])
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ouvinte = App.addListener('backButton', () => {
      const decisao = decidirVoltar(caminho.current)
      if (decisao === 'minimizar') void App.minimizeApp()
      else if (decisao === 'voltar') {
        if (window.history.length > 1) navigate(-1)
        else navigate('/', { replace: true })
      }
    })
    return () => {
      void ouvinte.then((o) => o.remove())
    }
  }, [navigate])
}
