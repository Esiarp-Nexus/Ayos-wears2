self.addEventListener('push', (event) => {
  let payload = {}
  try {
    payload = event.data ? event.data.json() : {}
  } catch {
    payload = { body: event.data?.text() || 'There is something new at AYO’S WEARS.' }
  }

  const title = payload.title || "AYO'S WEARS"
  const options = {
    body: payload.body || 'Discover what is new at AYO’S WEARS.',
    icon: '/favicon.svg',
    badge: '/favicon.svg',
    image: payload.image || undefined,
    tag: payload.tag || 'ayos-wears-store-update',
    renotify: true,
    data: { url: payload.url || '/shop/notifications' },
  }

  event.waitUntil(self.registration.showNotification(title, options))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL(event.notification.data?.url || '/shop/notifications', self.location.origin).href
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    for (const client of clientsList) {
      if ('focus' in client) {
        await client.focus()
        if ('navigate' in client) await client.navigate(target)
        return
      }
    }
    await self.clients.openWindow(target)
  })())
})
