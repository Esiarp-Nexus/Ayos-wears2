import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/robots.txt')({
  server: {
    handlers: {
      GET: ({ request }) => {
        const sitemapUrl = new URL('/sitemap.xml', request.url).toString()
        const robots = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /shop/cart
Disallow: /shop/billing
Disallow: /shop/checkout
Disallow: /shop/checkout-success
Disallow: /shop/orders
Disallow: /shop/profile
Disallow: /shop/notifications
Disallow: /reset-password

Sitemap: ${sitemapUrl}
`

        return new Response(robots, {
          headers: {
            'Content-Type': 'text/plain; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        })
      },
    },
  },
})
