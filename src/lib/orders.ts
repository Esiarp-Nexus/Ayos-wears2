import { sampleOrders, type Order } from '@/data/fixtures'
import type { Customer } from '@/lib/store'
import { getSupabaseClient } from '@/lib/supabase'

export interface SupabaseOrderItem {
  product_id: string | null
  name: string
  image: string | null
  price: number
  quantity: number
  size: string | null
  style: string | null
}

export interface SupabaseOrder {
  id: string
  customer_id: string
  reference: string
  status: string
  payment_status: string
  payment_reference: string | null
  payment_method: string | null
  subtotal: number
  delivery_fee: number
  total: number
  delivery_address: string
  delivery_city: string
  delivery_state: string
  delivery_instructions: string | null
  tracking: string | null
  created_at: string
  order_items: SupabaseOrderItem[]
}

export function mapSupabaseOrder(row: SupabaseOrder): Order {
  const supabase = getSupabaseClient()
  return {
    reference: row.reference,
    createdAt: row.created_at,
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    items: row.order_items.map((item) => ({
      productId: item.product_id || '',
      name: item.name,
      image: item.image
        ? item.image.startsWith('http') || item.image.startsWith('/')
          ? item.image
          : supabase?.storage.from('product-images').getPublicUrl(item.image).data.publicUrl || '/img/hero.png'
        : '/img/hero.png',
      price: item.price,
      quantity: item.quantity,
      ...(item.size ? { size: item.size } : {}),
    })),
    subtotal: row.subtotal,
    deliveryFee: row.delivery_fee,
    total: row.total,
    paymentStatus: row.payment_status as Order['paymentStatus'],
    ...(row.payment_reference ? { paymentReference: row.payment_reference } : {}),
    ...(row.payment_method ? { paymentMethod: row.payment_method } : {}),
    status: row.status as Order['status'],
    delivery: {
      address: row.delivery_address,
      city: row.delivery_city,
      state: row.delivery_state,
      ...(row.delivery_instructions ? { instructions: row.delivery_instructions } : {}),
      ...(row.tracking ? { tracking: row.tracking } : {}),
    },
  }
}

export async function getOwnOrders(customer: Customer | null): Promise<{ orders: Order[]; error: string }> {
  const supabase = getSupabaseClient()
  if (!supabase) {
    const preview = customer?.email
      ? sampleOrders.filter((order) => order.customerEmail.toLowerCase() === customer.email.toLowerCase())
      : []
    return { orders: preview, error: '' }
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData.session) return { orders: [], error: 'Please sign in again.' }

  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', sessionData.session.user.id)
    .order('created_at', { ascending: false })

  if (error) return { orders: [], error: error.message }
  return { orders: ((data || []) as SupabaseOrder[]).map(mapSupabaseOrder), error: '' }
}

export async function getOwnOrder(reference: string, customer: Customer | null): Promise<{ order: Order | null; error: string }> {
  const supabase = getSupabaseClient()
  if (!supabase) {
    const preview = customer?.email
      ? sampleOrders.find((order) => order.reference === reference && order.customerEmail.toLowerCase() === customer.email.toLowerCase())
      : undefined
    return { order: preview || null, error: preview ? '' : 'Order not found.' }
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData.session) return { order: null, error: 'Please sign in again.' }

  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('customer_id', sessionData.session.user.id)
    .eq('reference', reference)
    .maybeSingle()

  if (error) return { order: null, error: error.message }
  if (!data) return { order: null, error: 'Order not found.' }
  return { order: mapSupabaseOrder(data as SupabaseOrder), error: '' }
}
