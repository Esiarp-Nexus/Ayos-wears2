import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Clock3, Package, ShoppingBag, Users, WalletCards } from 'lucide-react'
import { adminCustomers, adminOrders, salesLast7Days } from '@/data/fixtures'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/')({
  head: () => seo({ title: 'Admin Overview', description: 'AYO’S WEARS sales and operations overview.', path: '/admin', noindex: true }),
  component: AdminOverview,
})

function AdminOverview() {
  const [stats, setStats] = useState(() => !isPreviewMode
    ? { revenue: 0, pending: 0, confirmed: 0, delivered: 0, customers: 0, sales: [] as typeof salesLast7Days, recent: [] as Array<{ reference: string; customerName: string; total: number }> }
    : {
      revenue: adminOrders.filter((order) => order.paymentStatus === 'paid').reduce((sum, order) => sum + order.total, 0),
      pending: adminOrders.filter((order) => order.status === 'Awaiting Confirmation').length,
      confirmed: adminOrders.filter((order) => order.status === 'Confirmed').length,
      delivered: adminOrders.filter((order) => order.status === 'delivered').length,
      customers: adminCustomers.length,
      sales: salesLast7Days,
      recent: adminOrders.slice(0, 5).map((order) => ({ reference: order.reference, customerName: order.customerName, total: order.total })),
    })
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setLoading(false)
      return
    }

    const start = new Date()
    start.setUTCHours(0, 0, 0, 0)
    start.setUTCDate(start.getUTCDate() - 6)
    void Promise.all([
      supabase.from('orders').select('total'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'Awaiting Confirmation'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'Confirmed'),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('status', 'Delivered'),
      supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'customer'),
      supabase.from('orders').select('total,created_at').gte('created_at', start.toISOString()),
      supabase.from('orders').select('reference,total,customer_id').order('created_at', { ascending: false }).limit(5),
    ]).then(async ([allTotals, pending, confirmed, delivered, customers, weekly, latest]) => {
      const failed = [allTotals, pending, confirmed, delivered, customers, weekly, latest].find((result) => result.error)
      if (failed?.error) {
        console.error('Failed to load dashboard statistics:', failed.error)
        setError('Dashboard statistics could not be loaded.')
        setLoading(false)
        return
      }

      const recentRows = latest.data || []
      const recentCustomerIds = [...new Set(recentRows.map((row) => row.customer_id))]
      const { data: profiles, error: profileError } = recentCustomerIds.length
        ? await supabase.from('profiles').select('id,full_name').in('id', recentCustomerIds)
        : { data: [], error: null }
      if (profileError) {
        console.error('Failed to load recent order customer details:', profileError)
        setError('Recent order customer details could not be loaded.')
        setLoading(false)
        return
      }
      const names = new Map((profiles || []).map((profile) => [profile.id, profile.full_name]))
      const values = new Map<string, number>()
      for (let offset = 6; offset >= 0; offset--) {
        const date = new Date()
        date.setUTCHours(0, 0, 0, 0)
        date.setUTCDate(date.getUTCDate() - offset)
        values.set(date.toISOString().slice(0, 10), 0)
      }
      for (const row of weekly.data || []) {
        const day = row.created_at.slice(0, 10)
        if (values.has(day)) values.set(day, (values.get(day) || 0) + row.total)
      }
      setStats({
        revenue: (allTotals.data || []).reduce((sum, row) => sum + row.total, 0),
        pending: pending.count || 0,
        confirmed: confirmed.count || 0,
        delivered: delivered.count || 0,
        customers: customers.count || 0,
        sales: [...values].map(([day, value]) => ({
          label: new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }),
          value,
        })),
        recent: recentRows.map((row) => ({
          reference: row.reference,
          customerName: names.get(row.customer_id) || '',
          total: row.total,
        })),
      })
      setLoading(false)
    }).catch((cause: unknown) => {
      console.error('Unexpected failure while loading dashboard statistics:', cause)
      setError('Dashboard statistics could not be loaded.')
      setLoading(false)
    })
  }, [])

  const max = Math.max(...stats.sales.map((day) => day.value), 1)

  return (
    <div>
      <header>
        <p className="eyebrow">Control centre</p>
        <h1 className="display mt-2 text-5xl">Overview</h1>
      </header>

      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metric icon={WalletCards} label="Order value" value={loading ? '…' : formatNaira(stats.revenue)} />
        <Metric icon={Clock3} label="Pending requests" value={loading ? '…' : String(stats.pending)} />
        <Metric icon={Package} label="Confirmed" value={loading ? '…' : String(stats.confirmed)} />
        <Metric icon={ShoppingBag} label="Delivered" value={loading ? '…' : String(stats.delivered)} />
        <Link to="/admin/customers" className="block rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"><Metric icon={Users} label="Customers" value={loading ? '…' : String(stats.customers)} /></Link>
      </div>

      <section className="glass mt-6 p-5 sm:p-7">
        <div className="flex items-end justify-between">
          <div><p className="eyebrow">Last 7 days</p><h2 className="display mt-1 text-3xl">Sales</h2></div>
          <Link to="/admin/orders" className="text-sm font-semibold text-accent">Manage orders</Link>
        </div>
        <div className="mt-6 flex h-48 items-end gap-2 sm:gap-4" aria-label="Sales chart">
          {stats.sales.map((day) => (
            <div key={day.label} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="w-full max-w-12 rounded-t-xl bg-accent/80" style={{ height: `${Math.max(4, (day.value / max) * 100)}%` }} title={formatNaira(day.value)} />
              <span className="text-xs text-muted">{day.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="glass mt-6 p-5 sm:p-7">
        <p className="eyebrow">Recent orders</p>
        <div className="mt-4 space-y-3">
          {stats.recent.map((order) => (
            <Link key={order.reference} to="/admin/orders" className="flex items-center justify-between gap-3 rounded-xl border border-line p-3 hover:border-[var(--accent)]">
              <div><p className="font-bold">{order.reference}</p><p className="mt-1 text-xs text-muted">{order.customerName || 'Customer'}</p></div>
              <p className="text-sm font-bold">{formatNaira(order.total)}</p>
            </Link>
          ))}
          {!loading && !stats.recent.length && <p className="text-sm text-muted">No orders yet.</p>}
        </div>
      </section>
    </div>
  )
}

function Metric({ icon: Icon, label, value }: { icon: typeof Package; label: string; value: string }) {
  return (
    <section className="glass p-4 sm:p-5">
      <Icon size={18} className="text-accent" />
      <p className="mt-3 text-xs text-muted">{label}</p>
      <p className="mt-1 text-lg font-bold sm:text-2xl">{value}</p>
    </section>
  )
}
