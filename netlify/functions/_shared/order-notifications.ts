export type NotificationStatus = 'sent' | 'not_configured' | 'failed'

interface OrderNotification {
  customerName: string
  customerEmail?: string
  customerPhone: string
  orderReference: string
  summary: string
}

export async function sendOrderNotifications(order: OrderNotification) {
  const [email, whatsapp] = await Promise.all([
    sendEmail(order),
    sendWhatsApp(order),
  ])
  return { email, whatsapp }
}

async function sendEmail(order: OrderNotification): Promise<NotificationStatus> {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM
  if (!apiKey || !from || !order.customerEmail) return 'not_configured'

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [order.customerEmail],
        subject: `AYO'S WEARS order ${order.orderReference}`,
        text: `Hello ${order.customerName},\n\n${order.summary}\n\nOrder reference: ${order.orderReference}\nPhone: ${order.customerPhone}`,
      }),
      signal: AbortSignal.timeout(10_000),
    })
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}

async function sendWhatsApp(order: OrderNotification): Promise<NotificationStatus> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID
  const recipient = process.env.WHATSAPP_ORDER_RECIPIENT?.replace(/\D/g, '')
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME
  const language = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en'
  if (!token || !phoneNumberId || !recipient || !/^\d{8,15}$/.test(recipient) || !templateName) return 'not_configured'

  try {
    const response = await fetch(`https://graph.facebook.com/v22.0/${encodeURIComponent(phoneNumberId)}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: recipient,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
          components: [{
            type: 'body',
            parameters: [
              { type: 'text', text: order.customerName },
              { type: 'text', text: order.customerPhone },
              { type: 'text', text: order.orderReference },
              { type: 'text', text: order.summary },
            ],
          }],
        },
      }),
      signal: AbortSignal.timeout(10_000),
    })
    return response.ok ? 'sent' : 'failed'
  } catch {
    return 'failed'
  }
}
