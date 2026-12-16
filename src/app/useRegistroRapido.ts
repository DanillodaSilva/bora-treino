import { App } from '@capacitor/app'
import { liveQuery } from 'dexie'
import { useEffect } from 'react'
import { db } from '@/db/banco'
import {
  publicarRetrato,
  sincronizarRegistroRapido,
  type ConfigRegistroRapido,
} from '@/db/registroRapido'
import { sessaoEmAndamento } from '@/db/repositorios'
import { registroRapido, registroRapidoDisponivel } from '@/nativo/registroRapido'
import { useRegistroRapido as useEstadoRapido } from '@/store/registroRapido'
import { useUi } from '@/store/ui'

export const ESPERA_PUBLICAR_MS = 300

function config(): ConfigRegistroRapido {
  const s = useUi.getState()
  return { ligado: s.rapidoLigado, modo: s.rapidoModo }
}

async function seriesEmAndamento() {
  const sessao = await sessaoEmAndamento()
  return sessao ? [sessao, ...(await db.series.where('sessaoId').equals(sessao.id).toArray())] : []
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

export async function atualizarSobreposicao(): Promise<void> {
  const { sobreposicao } = await registroRapido().estado()
  useEstadoRapido.getState().definirSobreposicao(sobreposicao)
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
    void atualizarSobreposicao().catch(() => undefined)

    const assinatura = liveQuery(() =>
      Promise.all([
        db.sessoes.count(),
        db.series.count(),
        seriesEmAndamento(),
        db.treinos.toArray(),
        db.exercicios.toArray(),
        db.fichas.count(),
        db.perfil.get('perfil'),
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
        void atualizarSobreposicao().catch(() => undefined)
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
