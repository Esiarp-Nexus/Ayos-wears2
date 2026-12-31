import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.ayoswears.store',
  appName: "AYO'S WEARS",
  webDir: 'www',
  // Load the verified production storefront inside the native Android shell.\n  // The APK workflow also applies the approved AYO'S WEARS launcher icon.\n  server: {
    url: 'https://ayoswears.vercel.app',
    cleartext: false,
    androidScheme: 'https',
  },
  android: {
    allowMixedContent: false,
  },
}

export default config
