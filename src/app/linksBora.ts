import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { useEffect } from 'react'
import { extrairCodigo } from '@/dominio/amigos'
import { sessaoEmAndamento } from '@/db/repositorios'
import { useFolhaAcademia } from '@/store/academia'
import { useUi } from '@/store/ui'

export type DestinoLink =
  | { tipo: 'sessao'; id: string }
  | { tipo: 'treinoHoje' }
  | { tipo: 'academia' }
  | { tipo: 'amigo'; codigo: string }
  | { tipo: 'ficha'; codigo: string }

const ID = /^[\w-]{1,64}$/

export function destinoDoLink(url: string): DestinoLink | null {
  let link: URL
  try {
    link = new URL(url)
  } catch {
    return null
  }
  if (link.protocol !== 'bora:') return null
  const partes = `${link.host}${link.pathname}`.split('/').filter(Boolean)
  if (partes.length === 2 && partes[0] === 'sessao' && ID.test(partes[1]))
    return { tipo: 'sessao', id: partes[1] }
  if (partes.length === 2 && partes[0] === 'treino' && partes[1] === 'hoje')
    return { tipo: 'treinoHoje' }
  if (partes.length === 2 && partes[0] === 'academia' && partes[1] === 'trocar')
    return { tipo: 'academia' }
  if (partes.length === 2 && (partes[0] === 'amigo' || partes[0] === 'ficha')) {
    const codigo = extrairCodigo(partes[1])
    if (codigo) return { tipo: partes[0], codigo }
  }
  return null
}

type Tratador = (destino: DestinoLink) => void | Promise<void>

const tratadores: Partial<Record<DestinoLink['tipo'], Tratador>> = {
  sessao: async (d) => {
    if (d.tipo !== 'sessao') return
    const { router } = await import('./router')
    await router.navigate(`/sessao/${d.id}`)
  },
  treinoHoje: async () => {
    const [{ router }, { abrirTreinoDeHoje }] = await Promise.all([
      import('./router'),
      import('./treinoDeHoje'),
    ])
    await router.navigate(await abrirTreinoDeHoje())
  },
  academia: async () => {
    const { router } = await import('./router')
    const sessao = await sessaoEmAndamento()
    await router.navigate(sessao ? `/sessao/${sessao.id}` : '/')
    useFolhaAcademia.getState().abrir()
  },
  amigo: async (d) => {
    if (d.tipo !== 'amigo') return
    useUi.setState({ convitePendente: d.codigo })
    const { router } = await import('./router')
    await router.navigate('/')
  },
  ficha: async (d) => {
    if (d.tipo !== 'ficha') return
    useUi.setState({ fichaPendente: d.codigo })
    const { router } = await import('./router')
    await router.navigate('/')
  },
}

export function tratarLink(tipo: DestinoLink['tipo'], tratador: Tratador): void {
  tratadores[tipo] = tratador
}

export function useLinksBora(): void {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const ouvinte = App.addListener('appUrlOpen', ({ url }) => {
      const destino = destinoDoLink(url)
      if (destino) void tratadores[destino.tipo]?.(destino)
    })
    return () => void ouvinte.then((h) => h.remove())
  }, [])
}
