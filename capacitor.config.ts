import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'app.bora.treino',
  appName: 'Bora',
  webDir: 'dist',
  plugins: {
    SocialLogin: {
      providers: { google: true, facebook: false, apple: false, twitter: false },
      logLevel: 1,
    },
    LocalNotifications: {
      smallIcon: 'rr_ic_notificacao',
    },
  },
}

export default config
