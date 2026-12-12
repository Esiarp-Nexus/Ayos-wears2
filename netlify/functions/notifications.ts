import { z } from 'zod'

const NotificationRequest = z.object({
  channel: z.enum(['email', 'whatsapp']),
  customerName: z.string().trim().min(1).max(120),
  customerEmail: z.string().trim().email().max(254).optional(),
  customerPhone: z.string().trim().min(8).max(24).optional(),
  orderReference: z.string().trim().min(1).max(80),
  summary: z.string().trim().min(1).max(1000),
})

const json = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

async function authorizedAdministrator(event: { headers: Record<string, string | undefined> }) {
  const supabaseUrl = process.env.SUPABASE_URL
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY
  const authorization = event.headers.authorization
  if (!supabaseUrl || !serviceRole || !authorization?.startsWith('Bearer ')) return null

  const token = authorization.slice('Bearer '.length)
  const userResponse = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { apikey: serviceRole, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8_000),
  })
  if (!userResponse.ok) return null
  const user = await userResponse.json() as { id?: string }
  if (!user.id) return null

  const profileResponse = await fetch(`${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&select=role`, {
    headers: { apikey: serviceRole, Authorization: `Bearer ${serviceRole}` },
    signal: AbortSignal.timeout(8_000),
  })
  if (!profileResponse.ok) return null
  const profiles = await profileResponse.json() as Array<{ role?: string }>
  return profiles[0]?.role === 'administrator' ? user : null
}

export async function handler(event: { httpMethod: string; headers: Record<string, string | undefined>; body: string | null }) {
  if (event.httpMethod !== 'POST') return json(405, { status: 'failed', message: 'Method not allowed' })
  try {
    if (!await authorizedAdministrator(event)) return json(401, { status: 'failed', message: 'Unauthorized' })
  } catch {
    return json(502, { status: 'failed', message: 'Administrator access could not be verified' })
  }

  let input: unknown
  try {
    input = JSON.parse(event.body || '{}')
  } catch {
    return json(400, { status: 'failed', message: 'Invalid request' })
  }
  const parsed = NotificationRequest.safeParse(input)
  if (!parsed.success) return json(400, { status: 'failed', message: 'Invalid order notification details' })
  const body = parsed.data
  const { orderReference, customerName, summary } = body

  if (body.channel === 'email') {
    if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) {
      return json(200, { status: 'not_configured', message: 'Email provider is not configured' })
    }
    if (!body.customerEmail) return json(400, { status: 'failed', message: 'Customer email is required' })
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.RESEND_FROM,
          to: [body.customerEmail],
          subject: `AYO'S WEARS order ${orderReference}`,
          text: `Hello ${customerName},\n\n${summary}\n\nOrder reference: ${orderReference}`,
        }),
        signal: AbortSignal.timeout(8_000),
      })
      return response.ok
        ? json(200, { status: 'sent', message: 'Email sent' })
        : json(502, { status: 'failed', message: 'Email provider rejected the request' })
    } catch {
      return json(502, { status: 'failed', message: 'Email provider could not be reached' })
    }
  }

  if (body.channel === 'whatsapp') {
    const recipient = process.env.WHATSAPP_ORDER_RECIPIENT?.replace(/\D/g, '')
    const templateName = process.env.WHATSAPP_TEMPLATE_NAME
    if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID || !recipient || !templateName) {
      return json(200, { status: 'not_configured', message: 'WhatsApp provider is not configured' })
    }
    if (!body.customerPhone) return json(400, { status: 'failed', message: 'Customer phone is required' })
    try {
      const response = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'template',
          template: {
            name: templateName,
            language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en' },
            components: [{
              type: 'body',
              parameters: [
                { type: 'text', text: customerName },
                { type: 'text', text: body.customerPhone },
                { type: 'text', text: orderReference },
                { type: 'text', text: summary },
              ],
            }],
          },
        }),
        signal: AbortSignal.timeout(8_000),
      })
      return response.ok
        ? json(200, { status: 'sent', message: 'WhatsApp sent' })
        : json(502, { status: 'failed', message: 'WhatsApp provider rejected the request' })
    } catch {
      return json(502, { status: 'failed', message: 'WhatsApp provider could not be reached' })
    }
  }

  return json(400, { status: 'failed', message: 'Unsupported notification channel' })
}
