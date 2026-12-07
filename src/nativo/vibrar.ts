import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'

const nativo = () => Capacitor.isNativePlatform()

function seguro(acao: () => Promise<void>): void {
  if (!nativo()) return
  acao().catch(() => undefined)
}

export const vibrar = {
  serie: () => seguro(() => Haptics.impact({ style: ImpactStyle.Light })),
  sucesso: () => seguro(() => Haptics.notification({ type: NotificationType.Success })),
  fimDescanso: () =>
    seguro(async () => {
      await Haptics.impact({ style: ImpactStyle.Medium })
      await new Promise((r) => setTimeout(r, 180))
      await Haptics.impact({ style: ImpactStyle.Medium })
    }),
}
