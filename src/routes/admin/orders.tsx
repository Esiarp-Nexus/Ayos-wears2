import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useState } from 'react'
import { MessageCircle, Search } from 'lucide-react'
import { adminOrders, type OrderStatus } from '@/data/fixtures'
import { StatusBadge } from '@/components/OrderParts'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'
import { mapSupabaseOrder, type SupabaseOrder } from '@/lib/orders'

export const Route = createFileRoute('/admin/orders')({
  head: () => seo({ title: 'Order Management', description: 'Manage AYO’S WEARS orders and delivery statuses.', path: '/admin/orders', noindex: true }),
  component: AdminOrders,
})

const statuses: OrderStatus[] = ['Awaiting Confirmation', 'Confirmed', 'Processing', 'Dispatched', 'Delivered', 'Cancelled']

function AdminOrders() {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<'all' | OrderStatus>('all')
  const [orders, setOrders] = useState(isPreviewMode ? adminOrders : [])
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    supabase.from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false })
      .then(async ({ data, error: loadError }) => {
        if (loadError) {
          setError(loadError.message)
          setLoading(false)
          return
        }
        const rows = (data || []) as Array<SupabaseOrder & { customer_id: string }>
        const customerIds = [...new Set(rows.map((row) => row.customer_id))]
        const { data: profiles, error: profileError } = customerIds.length
          ? await supabase.from('profiles').select('id, full_name, email, phone').in('id', customerIds)
          : { data: [], error: null }
        if (profileError) {
          setError(profileError.message)
          setLoading(false)
          return
        }
        const profilesById = new Map((profiles || []).map((profile) => [profile.id, profile]))
        setOrders(rows.map((row) => {
          const order = mapSupabaseOrder(row)
          const profile = profilesById.get(row.customer_id)
          return {
            ...order,
            customerName: profile?.full_name || '',
            customerEmail: profile?.email || '',
            customerPhone: profile?.phone || '',
          }
        }))
        setLoading(false)
      })
  }, [])

  const filtered = useMemo(() => orders.filter((order) => {
    const term = query.toLowerCase()
    return (status === 'all' || order.status === status) && (!term || `${order.reference} ${order.customerName} ${order.customerEmail}`.toLowerCase().includes(term))
  }), [orders, query, status])

  async function updateStatus(reference: string, next: OrderStatus) {
    if (!isSupabaseConfigured) {
      setOrders((current) => current.map((order) => order.reference === reference ? { ...order, status: next } : order))
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return setError('Supabase is unavailable.')
    const { error: updateError } = await supabase.from('orders').update({ status: next, updated_at: new Date().toISOString() }).eq('reference', reference)
    if (updateError) return setError(updateError.message)
    setOrders((current) => current.map((order) => order.reference === reference ? { ...order, status: next } : order))
  }

  return (
    <div>
      <header><p className="eyebrow">Fulfilment</p><h1 className="display mt-2 text-5xl">Orders</h1></header>
      <div className="glass mt-6 flex flex-wrap gap-3 p-3">
        <div className="relative min-w-56 flex-1"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="field !pl-11" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search reference or customer" aria-label="Search orders" /></div>
        <select className="field !w-auto" value={status} onChange={(event) => setStatus(event.target.value as 'all' | OrderStatus)} aria-label="Filter order status"><option value="all">All statuses</option>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</select>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      <div className="mt-4 space-y-3">
        {filtered.map((order) => (
          <article key={order.reference} className="glass p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="font-bold">{order.reference}</p><p className="mt-1 text-xs text-muted">{order.customerName || 'Customer'} · {order.customerEmail}</p><p className="mt-1 text-xs text-muted">{order.customerPhone}</p></div>
              <div className="flex items-center gap-2">
                {order.customerPhone && <a className="icon-btn" target="_blank" rel="noreferrer" href={`https://wa.me/${order.customerPhone.replace(/\D/g, '')}`} aria-label={`WhatsApp ${order.customerName}`}><MessageCircle size={16} /></a>}
                <StatusBadge status={order.status} />
              </div>
            </div>
            <ul className="mt-3 space-y-1 text-xs text-muted">{order.items.map((item, index) => <li key={`${order.reference}-${item.productId}-${index}`}>{item.quantity} × {item.name}{item.size ? ` · ${item.size}` : ''}</li>)}</ul>
            <p className="mt-3 text-xs text-muted">{order.delivery.address}, {order.delivery.city}, {order.delivery.state}</p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3"><p className="text-sm font-bold">{formatNaira(order.total)}</p><label className="text-xs text-muted">Status<select className="field mt-1 !h-10 !w-48" value={order.status} onChange={(event) => updateStatus(order.reference, event.target.value as OrderStatus)}>{statuses.map((item) => <option key={item} value={item}>{item.replaceAll('_', ' ')}</option>)}</select></label></div>
          </article>
        ))}
        {loading && <div role="status" className="glass px-6 py-14 text-center text-sm text-muted">Loading orders…</div>}
        {!loading && !filtered.length && <div className="glass px-6 py-14 text-center"><p className="display text-3xl">No matching orders</p></div>}
      </div>
    </div>
  )
}
