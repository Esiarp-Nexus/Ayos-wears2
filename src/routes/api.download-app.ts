import { createFileRoute } from '@tanstack/react-router'

const APK_URL = 'https://github.com/Esiarp-Nexus/Ayos-wears2/releases/download/android-latest/ayos-wears.apk'

export const Route = createFileRoute('/api/download-app')({
  server: {
    handlers: {
      GET: async () => {
        try {
          // Fetch the release asset on the server so the browser never navigates
          // to GitHub or exposes its release URL in the address bar.
          const upstream = await fetch(APK_URL, { redirect: 'follow' })
          if (!upstream.ok || !upstream.body) {
            return new Response('The app download is temporarily unavailable. Please try again.', {
              status: 502,
              headers: { 'Cache-Control': 'no-store' },
            })
          }

          const headers = new Headers({
            'Content-Type': 'application/vnd.android.package-archive',
            'Content-Disposition': 'attachment; filename="ayos-wears.apk"',
            'Cache-Control': 'public, max-age=300',
            'X-Content-Type-Options': 'nosniff',
          })
          const contentLength = upstream.headers.get('content-length')
          if (contentLength) headers.set('Content-Length', contentLength)

          return new Response(upstream.body, { status: 200, headers })
        } catch {
          return new Response('The app download is temporarily unavailable. Please try again.', {
            status: 502,
            headers: { 'Cache-Control': 'no-store' },
          })
        }
      },
    },
  },
})
