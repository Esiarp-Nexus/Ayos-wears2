/** Builds the click-to-chat link customers use to send their measurements. */
export function measurementMessage(opts: { customerName: string; orderRef: string; items: string[] }) {
  return [
    `Hello AYO'S WEARS 👋`,
    ``,
    `My name is ${opts.customerName}.`,
    `Order reference: ${opts.orderRef}`,
    `Outfits purchased: ${opts.items.join(', ')}`,
    ``,
    `I'd like to submit my clothing measurements for this order. Please let me know which measurements you need for each outfit.`,
  ].join('\n')
}

export function whatsappLink(number: string, message: string) {
  const digits = number.replace(/\D/g, '')
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
}

export function orderRequestMessage(opts: {
  customerName: string
  customerEmail: string
  customerPhone: string
  customerWhatsapp: string
  orderRef: string
  country: string
  state: string
  city: string
  address: string
  deliveryInstructions: string
  items: Array<{ name: string; quantity: number; unitPrice: number; subtotal: number }>
  total: number
}) {
  const lines = [
    'Hello Ayo’s Wears!',
    '',
    'I would like to place an order.',
    '',
    'ORDER DETAILS',
    '',
    `Order Reference: ${opts.orderRef}`,
    '',
    'CUSTOMER INFORMATION',
    '',
    `Full Name: ${opts.customerName}`,
    `Email: ${opts.customerEmail}`,
    `Phone Number: ${opts.customerPhone}`,
    `WhatsApp Number: ${opts.customerWhatsapp}`,
    '',
    'SELECTED PRODUCTS',
    '',
  ]

  opts.items.forEach((item, index) => {
    lines.push(
      `${index + 1}. Product Name: ${item.name}`,
      `   Quantity: ${item.quantity}`,
      `   Unit Price: ₦${item.unitPrice.toLocaleString('en-NG')}`,
      `   Subtotal: ₦${item.subtotal.toLocaleString('en-NG')}`,
      '',
    )
  })

  lines.push(
    `TOTAL BILLING AMOUNT: ₦${opts.total.toLocaleString('en-NG')}`,
    '',
    'DELIVERY INFORMATION',
    '',
    `Country: ${opts.country}`,
    `State: ${opts.state}`,
    `City: ${opts.city}`,
    `Delivery Address: ${opts.address}`,
    `Delivery Notes: ${opts.deliveryInstructions || 'None'}`,
    '',
    'Please confirm the availability of these products and let me know the payment and delivery arrangements.',
    '',
    'Thank you!',
  )
  return lines.join('\n')
}
