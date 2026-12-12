export const SITE_URL = import.meta.env.VITE_SITE_URL
export const SITE_NAME = "AYO'S WEARS"

export function authRedirectUrl(path: string) {
  const destination = new URL(path, SITE_URL)
  if (destination.origin !== new URL(SITE_URL).origin) {
    throw new Error('Authentication redirects must stay on the configured site origin.')
  }
  return destination.toString()
}

/** Page-level title, description, Open Graph and canonical tags. */
export function seo({
  title,
  description,
  path,
  image = '/img/hero.png',
  noindex = false,
}: {
  title: string
  description: string
  path: string
  image?: string
  noindex?: boolean
}) {
  const fullTitle = title === SITE_NAME ? `${SITE_NAME} — Premium Nigerian Fashion` : `${title} | ${SITE_NAME}`
  const url = `${SITE_URL}${path}`
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: description },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: description },
      { property: 'og:url', content: url },
      { property: 'og:image', content: `${SITE_URL}${image}` },
      { name: 'twitter:title', content: fullTitle },
      { name: 'twitter:description', content: description },
      ...(noindex ? [{ name: 'robots', content: 'noindex, nofollow' }] : []),
    ],
    links: [{ rel: 'canonical', href: url }],
  }
}
