import type { SupabaseClient } from '@supabase/supabase-js'

const vapidPublicKey = import.meta.env.VITE_WEB_PUSH_PUBLIC_KEY as string | undefined

function decodeVapidKey(value: string) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const raw = atob(padded)
  return Uint8Array.from(raw, (character) => character.charCodeAt(0))
}

export function supportsPushNotifications() {
  return typeof window !== 'undefined'
    && 'serviceWorker' in navigator
    && 'PushManager' in window
    && 'Notification' in window
}

export async function enableCustomerPushNotifications(supabase: SupabaseClient) {
  if (!supportsPushNotifications()) {
    throw new Error('Push notifications are not supported by this browser.')
  }
  if (!vapidPublicKey) {
    throw new Error('Push notifications have not been configured for this store yet.')
  }

  // Request permission before any asynchronous work so the browser still
  // recognizes this as a direct response to the customer's button tap.
  const permission = Notification.permission === 'default'
    ? await Notification.requestPermission()
    : Notification.permission
  if (permission !== 'granted') {
    throw new Error(permission === 'denied'
      ? 'Notifications are blocked in your browser settings. Allow them for AYO’S WEARS and try again.'
      : 'Notification permission was not granted.')
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser()
  if (userError || !user) throw new Error('Please sign in again to enable notifications.')

  const registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' })
  await navigator.serviceWorker.ready
  let subscription = await registration.pushManager.getSubscription()
  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: decodeVapidKey(vapidPublicKey) as BufferSource,
    })
  }

  const json = subscription.toJSON()
  const p256dh = json.keys?.p256dh
  const auth = json.keys?.auth
  if (!json.endpoint || !p256dh || !auth) {
    throw new Error('The browser returned an incomplete push subscription. Please try again.')
  }

  const { error } = await supabase.from('push_subscriptions').upsert({
    customer_id: user.id,
    endpoint: json.endpoint,
    p256dh,
    auth,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' })
  if (error) {
    await subscription.unsubscribe()
    throw new Error(error.message || 'Your notification preference could not be saved. Please try again.')
  }
}

export async function disableCustomerPushNotifications(supabase: SupabaseClient) {
  const registration = await navigator.serviceWorker.getRegistration('/')
  const subscription = await registration?.pushManager.getSubscription()
  if (!subscription) return

  const endpoint = subscription.endpoint
  const { error } = await supabase.from('push_subscriptions').delete().eq('endpoint', endpoint)
  if (error) throw new Error('Your notification preference could not be updated. Please try again.')
  await subscription.unsubscribe()
}

export async function hasCustomerPushSubscription() {
  if (!supportsPushNotifications()) return false
  const registration = await navigator.serviceWorker.getRegistration('/')
  return Boolean(await registration?.pushManager.getSubscription())
}
