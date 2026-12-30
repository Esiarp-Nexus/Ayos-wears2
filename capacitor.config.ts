import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.ayoswears.store',
  appName: "AYO'S WEARS",
  webDir: 'www',
  server: {
    url: 'https://ayos-wears-store.vercel.app',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
}

export default config
