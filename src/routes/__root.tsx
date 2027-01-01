import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'
import { ThemeProvider, themeBootScript } from '@/lib/theme'
import { StoreProvider } from '@/lib/store'
import { SITE_NAME, SITE_URL } from '@/lib/seo'
import { AppDownloadBanner } from '@/components/AppDownloadBanner'

import '../styles.css'

const siteDescription =
  "AYO'S WEARS is a premium Nigerian fashion house — bespoke agbada, senator outfits, native shirts and women's traditional designs, tailored to your measurements and delivered across Nigeria."

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
      { title: `${SITE_NAME} — Premium Nigerian Fashion` },
      { name: 'description', content: siteDescription },
      { name: 'theme-color', content: '#071B35' },
      { property: 'og:site_name', content: SITE_NAME },
      { property: 'og:title', content: `${SITE_NAME} — Premium Nigerian Fashion` },
      { property: 'og:description', content: siteDescription },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'en_NG' },
      { property: 'og:image', content: `${SITE_URL}/img/hero.png` },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
    links: [
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
      { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
      {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap',
      },
    ],
    scripts: [{ children: themeBootScript }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" data-theme="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        <div className="ambient" aria-hidden="true" />
        <ThemeProvider>
          <StoreProvider>
            {children}
            <AppDownloadBanner />
          </StoreProvider>
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
