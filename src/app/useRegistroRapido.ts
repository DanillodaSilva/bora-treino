import { App } from '@capacitor/app'
import { liveQuery } from 'dexie'
import { useEffect } from 'react'
import { db } from '@/db/banco'
import {
  publicarRetrato,
  sincronizarRegistroRapido,
  type ConfigRegistroRapido,
} from '@/db/registroRapido'
import { registroRapido, registroRapidoDisponivel } from '@/nativo/registroRapido'
import { useRegistroRapido as useEstadoRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

export const ESPERA_PUBLICAR_MS = 300

function config(): ConfigRegistroRapido {
  const s = useUi.getState()
  return { ligado: s.rapidoLigado, modo: s.rapidoModo }
}

let fila: Promise<unknown> = Promise.resolve()

function emSequencia(tarefa: () => Promise<unknown>): Promise<unknown> {
  fila = fila.then(tarefa).catch((erro: unknown) => {
    console.warn('Registro rápido:', erro)
  })
  return fila
}

export function sincronizar(): Promise<unknown> {
  return emSequencia(async () => {
    const { aplicadas } = await sincronizarRegistroRapido(config())
    if (aplicadas.length) useEstadoRapido.getState().marcarPeloVolume(aplicadas)
  })
}

export async function atualizarEstadoServico(): Promise<void> {
  const { notificacoes } = await registroRapido().estado()
  useEstadoRapido.getState().definirNotificacoes(notificacoes)
}

export async function garantirNotificacoes(): Promise<void> {
  if (!useUi.getState().rapidoLigado) return atualizarEstadoServico()
  const { notificacoes } = await registroRapido().pedirNotificacoes()
  useEstadoRapido.getState().definirNotificacoes(notificacoes)
}

export function useRegistroRapido(): void {
  useEffect(() => {
    if (!registroRapidoDisponivel()) return
    const plugin = registroRapido()
    let espera: ReturnType<typeof setTimeout> | undefined
    const publicarDepois = () => {
      clearTimeout(espera)
      espera = setTimeout(
        () => void emSequencia(() => publicarRetrato(config())),
        ESPERA_PUBLICAR_MS,
      )
    }
    void plugin.definirLigado({ ligado: useUi.getState().rapidoLigado }).catch(() => undefined)
    void sincronizar()
    void garantirNotificacoes().catch(() => undefined)

    const assinatura = liveQuery(() =>
      Promise.all([
        db.sessoes.count(),
        db.series.count(),
        db.treinos.count(),
        db.exercicios.count(),
        db.fichas.count(),
        db.perfil.count(),
      ]),
    ).subscribe({ next: publicarDepois, error: () => undefined })

    const desligarUi = useUi.subscribe((s, antes) => {
      if (s.rapidoLigado === antes.rapidoLigado && s.rapidoModo === antes.rapidoModo) return
      if (s.rapidoLigado !== antes.rapidoLigado) {
        void plugin.definirLigado({ ligado: s.rapidoLigado }).catch(() => undefined)
      }
      publicarDepois()
    })

    const ouvintes = [
      App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) return
        void sincronizar()
        void atualizarEstadoServico().catch(() => undefined)
      }),
      plugin.addListener('pendentesAtualizados', () => void sincronizar()),
    ]

    return () => {
      clearTimeout(espera)
      assinatura.unsubscribe()
      desligarUi()
      for (const o of ouvintes) void o.then((h) => h.remove())
    }
  }, [])
}
