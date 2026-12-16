import { App } from '@capacitor/app'
import { liveQuery } from 'dexie'
import { useEffect } from 'react'
import { db } from '@/db/banco'
import { notificacoesNativas } from '@/nativo/notificacoes'
import { reagendarCombinados, reagendarLembretes } from '@/nativo/lembretes'
import { useUi } from '@/store/ui'

export const ESPERA_LEMBRETES_MS = 1000

export function useLembretes(): void {
  useEffect(() => {
    if (!notificacoesNativas()) return
    let espera: ReturnType<typeof setTimeout> | undefined
    const reagendar = () => {
      clearTimeout(espera)
      espera = setTimeout(
        () => void reagendarLembretes().catch(() => undefined),
        ESPERA_LEMBRETES_MS,
      )
    }
    const assinatura = liveQuery(() =>
      Promise.all([
        db.sessoes.where('status').anyOf('concluida', 'em_andamento').count(),
        db.treinos.toArray(),
        db.fichas.toArray(),
        db.perfil.get('perfil'),
      ]),
    ).subscribe({ next: reagendar, error: () => undefined })
    const combinados = () => void reagendarCombinados().catch(() => undefined)
    const daDupla = liveQuery(() => db.amigos.get('amigos')).subscribe({
      next: combinados,
      error: () => undefined,
    })
    const desligarUi = useUi.subscribe((s, antes) => {
      if (
        s.lembreteLigado !== antes.lembreteLigado ||
        s.lembreteHora !== antes.lembreteHora ||
        s.lembreteDias !== antes.lembreteDias
      )
        reagendar()
    })
    const ouvintes = [
      App.addListener('appStateChange', ({ isActive }) => {
        if (!isActive) return
        reagendar()
        combinados()
      }),
      import('@capacitor/local-notifications').then(({ LocalNotifications }) =>
        LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
          if ((notification.extra as { destino?: string } | undefined)?.destino !== 'hoje') return
          void import('./router').then(({ router }) => router.navigate('/'))
        }),
      ),
    ]
    return () => {
      clearTimeout(espera)
      assinatura.unsubscribe()
      daDupla.unsubscribe()
      desligarUi()
      for (const o of ouvintes) void o.then((h) => h.remove())
    }
  }, [])
}
