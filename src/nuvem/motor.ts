import { App } from '@capacitor/app'
import { Capacitor, type PluginListenerHandle } from '@capacitor/core'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect } from 'react'
import { create } from 'zustand'
import { db } from '@/db/banco'
import { ouvirAlteracoes } from '@/db/marcarAlteracoes'
import { criarAgendador, type Agendador } from './agendador'
import { useConta } from './conta'
import { repositorio } from './nuvem'
import type { RepositorioNuvem } from './repositorio'
import { type ResultadoRodada, sincronizar } from './sincronizar'

interface EstadoMotor {
  uid: string | null
  sincronizando: boolean
  online: boolean
}

export const useMotor = create<EstadoMotor>(() => ({
  uid: null,
  sincronizando: false,
  online: typeof navigator === 'undefined' || navigator.onLine !== false,
}))

let agendador: Agendador | null = null
let repo: RepositorioNuvem | null = null
let desligar: (() => void)[] = []

async function rodar(uid: string): Promise<ResultadoRodada> {
  useMotor.setState({ sincronizando: true })
  try {
    return await sincronizar(db, repo ?? repositorio(), uid)
  } finally {
    useMotor.setState({ sincronizando: false })
  }
}

export function ligarNuvem(uid: string, repositorioNuvem?: RepositorioNuvem): void {
  if (useMotor.getState().uid === uid) return
  desligarNuvem()
  repo = repositorioNuvem ?? null
  useMotor.setState({ uid })
  agendador = criarAgendador(() => rodar(uid))
  agendador.iniciar()
  void agendador.agora()
  const aoMudarRede = () => useMotor.setState({ online: navigator.onLine !== false })
  window.addEventListener('online', aoMudarRede)
  window.addEventListener('offline', aoMudarRede)
  const pararDeOuvir = ouvirAlteracoes(() => agendador?.alterou())
  let ouvinteApp: Promise<PluginListenerHandle> | null = null
  if (Capacitor.isNativePlatform())
    ouvinteApp = App.addListener('appStateChange', ({ isActive }) => {
      if (isActive) void agendador?.agora()
    })
  desligar = [
    () => window.removeEventListener('online', aoMudarRede),
    () => window.removeEventListener('offline', aoMudarRede),
    pararDeOuvir,
    () => void ouvinteApp?.then((h) => h.remove()),
  ]
}

export function desligarNuvem(): void {
  agendador?.parar()
  agendador = null
  repo = null
  for (const f of desligar.splice(0)) f()
  useMotor.setState({ uid: null, sincronizando: false })
}

export async function sincronizarAgora(): Promise<ResultadoRodada | null> {
  const { uid } = useMotor.getState()
  if (!uid) return null
  return rodar(uid)
}

export function useMotorNuvem(): void {
  const uid = useConta((c) => c.usuario?.uid ?? null)
  const vinculo = useLiveQuery(async () => (await db.sync.get('estado'))?.uid ?? null, [])
  useEffect(() => {
    if (uid && vinculo === uid) ligarNuvem(uid)
    else if (vinculo !== undefined) desligarNuvem()
  }, [uid, vinculo])
}
