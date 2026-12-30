import { withSupabase } from 'npm:@supabase/server@^1'
import webpush from 'npm:web-push@3.6.7'

type PushEvent = 'new_product' | 'new_arrival' | 'restock' | 'product_update'

const siteUrl = 'https://ayos-wears-store.vercel.app'
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

    const userId = ctx.userClaims?.id
    if (!userId) return json({ error: 'Unauthorized' }, 401)

    const { data: profile, error: profileError } = await ctx.supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .maybeSingle()
    if (profileError || profile?.role !== 'administrator') {
      return json({ error: 'Administrator access required' }, 403)
    }

    let input: { productId?: string; event?: PushEvent }
    try {
      input = await req.json()
    } catch {
      return json({ error: 'Invalid request body' }, 400)
    }
    if (!input.productId || !['new_product', 'new_arrival', 'restock', 'product_update'].includes(input.event || '')) {
      return json({ error: 'A product and supported notification event are required' }, 400)
    }

    const { data: product, error: productError } = await ctx.supabaseAdmin
      .from('products')
      .select('id, slug, name, available, product_images(path, sort_order)')
      .eq('id', input.productId)
      .maybeSingle()
    if (productError || !product) return json({ error: 'Product could not be found' }, 404)

    const event = input.event as PushEvent
    if (!product.available && event !== 'new_product') {
      return json({ error: 'Only available products can trigger this notification' }, 409)
    }

    const copy = event === 'restock'
      ? { title: 'Back in stock', body: `${product.name} is available again. Take another look before it sells out.` }
      : event === 'new_arrival'
        ? { title: 'New arrivals have landed', body: `Meet ${product.name} — a fresh addition to the AYO’S WEARS collection.` }
        : event === 'product_update'
          ? { title: 'A piece worth another look', body: `${product.name} is available now. Explore it at AYO’S WEARS.` }
          : { title: 'A new piece has arrived', body: `Discover ${product.name}, now available at AYO’S WEARS.` }

    const imageRows = (product.product_images || []) as Array<{ path: string; sort_order: number }>
    const firstImage = [...imageRows].sort((a, b) => a.sort_order - b.sort_order)[0]
    const image = firstImage
      ? `${Deno.env.get('SUPABASE_URL')}/storage/v1/object/public/product-images/${firstImage.path.split('/').map(encodeURIComponent).join('/')}`
      : undefined
    const url = `${siteUrl}/shop/product/${encodeURIComponent(product.slug)}`

    const { data: customers, error: customersError } = await ctx.supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('role', 'customer')
    if (customersError) return json({ error: 'Customer audience could not be loaded' }, 500)

    if (customers?.length) {
      const { error: insertError } = await ctx.supabaseAdmin.from('notifications').insert(
        customers.map((customer) => ({
          customer_id: customer.id,
          kind: 'announcement',
          title: copy.title,
          body: copy.body,
          link: `/shop/product/${encodeURIComponent(product.slug)}`,
        })),
      )
      if (insertError) return json({ error: 'In-app notifications could not be saved' }, 500)
    }

    const publicKey = Deno.env.get('VAPID_PUBLIC_KEY')
    const privateKey = Deno.env.get('VAPID_PRIVATE_KEY')
    const subject = Deno.env.get('VAPID_SUBJECT') || 'mailto:hello@ayos-wears-store.vercel.app'
    if (!publicKey || !privateKey) {
      return json({ ok: true, inAppNotifications: customers?.length || 0, pushSent: 0, pushConfigured: false })
    }

    webpush.setVapidDetails(subject, publicKey, privateKey)
    const { data: subscriptions, error: subscriptionError } = await ctx.supabaseAdmin
      .from('push_subscriptions')
      .select('id, endpoint, p256dh, auth')
    if (subscriptionError) {
      return json({ ok: true, inAppNotifications: customers?.length || 0, pushSent: 0, pushConfigured: true, warning: 'Push subscriptions could not be loaded' })
    }

    const payload = JSON.stringify({
      title: copy.title,
      body: copy.body,
      url,
      image,
      tag: `ayos-product-${product.id}`,
    })
    const results = await Promise.allSettled((subscriptions || []).map(async (subscription) => {
      try {
        await webpush.sendNotification({
          endpoint: subscription.endpoint,
          keys: { p256dh: subscription.p256dh, auth: subscription.auth },
        }, payload)
        return true
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode
        if (statusCode === 404 || statusCode === 410) {
          await ctx.supabaseAdmin.from('push_subscriptions').delete().eq('id', subscription.id)
        }
        throw error
      }
    }))
    const pushSent = results.filter((result) => result.status === 'fulfilled').length
    return json({
      ok: true,
      inAppNotifications: customers?.length || 0,
      pushSent,
      pushFailed: results.length - pushSent,
      pushConfigured: true,
    })
  }),
}
