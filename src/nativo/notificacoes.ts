import { Capacitor } from '@capacitor/core'

export const notificacoesNativas = (): boolean =>
  Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'

export async function temPermissaoDeNotificar(): Promise<boolean> {
  if (!notificacoesNativas()) return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  return (await LocalNotifications.checkPermissions()).display === 'granted'
}

export async function pedirPermissaoDeNotificar(): Promise<boolean> {
  if (!notificacoesNativas()) return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  return (await LocalNotifications.requestPermissions()).display === 'granted'
}
