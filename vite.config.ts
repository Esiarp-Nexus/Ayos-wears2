import { defineConfig, loadEnv } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import { nitro } from 'nitro/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin-tanstack-start'

const isVercelBuild = process.env.NITRO_PRESET === 'vercel' || process.env.VERCEL === '1'

const config = defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const isProductionBuild = process.env.VERCEL_ENV === 'production'
    || (!process.env.VERCEL_ENV && (process.env.NITRO_PRESET === 'vercel' || process.env.VERCEL === '1'))
  const candidateSiteUrl = process.env.VERCEL_ENV === 'preview'
    ? process.env.VERCEL_URL || 'http://localhost:3000'
    : process.env.VERCEL_ENV === 'production'
      ? 'https://ayos-wears-store.vercel.app'
      : env.VITE_SITE_URL || (isProductionBuild ? 'https://ayos-wears-store.vercel.app' : 'http://localhost:3000')
  const siteUrl = new URL(candidateSiteUrl.includes('://') ? candidateSiteUrl : `https://${candidateSiteUrl}`).origin

  return {
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
    resolve: { tsconfigPaths: true },
    plugins: [
      tailwindcss(),
      ...(!isVercelBuild && command === 'build' ? [netlify()] : []),
      tanstackStart(),
      ...(isVercelBuild ? [nitro()] : []),
      viteReact(),
    ],
  }
})

export default config
