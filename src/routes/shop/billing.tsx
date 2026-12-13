import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { Copy, Loader2, MessageCircle, Minus, Plus } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Photo } from '@/components/Photo'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { useStore } from '@/lib/store'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { orderRequestMessage, whatsappLink } from '@/lib/whatsapp'

export const Route = createFileRoute('/shop/billing')({
  head: () => seo({ title: 'Billing Selection', description: 'Select the items to include in your AYO’S WEARS WhatsApp order request.', path: '/shop/billing', noindex: true }),
  component: BillingPage,
})

function BillingPage() {
  const { customer, cartLines, setQuantity, updateCustomer, removeLine, storeSettings, catalogueLoading, notify } = useStore()
  const navigate = useNavigate()
  const [selected, setSelected] = useState<Record<string, boolean>>(
    () => Object.fromEntries(cartLines.map((line) => [line.key, true])),
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [preparedLink, setPreparedLink] = useState('')
  const [preparedMessage, setPreparedMessage] = useState('')
  const [requestKey] = useState(() => crypto.randomUUID())

  useEffect(() => {
    setSelected((current) => {
      const next = { ...current }
      cartLines.forEach((line) => {
        if (!(line.key in next)) next[line.key] = true
      })
      return next
    })
  }, [cartLines])

  const selectedLines = useMemo(
    () => cartLines.filter((line) => selected[line.key]),
    [cartLines, selected],
  )
  const selectedSubtotal = selectedLines.reduce((sum, line) => sum + line.lineTotal, 0)

  if (!cartLines.length) {
    return (
      <div className="glass mx-auto max-w-lg p-8 text-center">
        <h1 className="display text-3xl">No items in your cart</h1>
        <button type="button" className="btn btn-primary mt-6" onClick={() => navigate({ to: '/shop/catalogue' })}>Browse catalogue</button>
      </div>
    )
  }

  function toggleAll(checked: boolean) {
    setSelected(Object.fromEntries(cartLines.map((line) => [line.key, checked])))
  }

  async function checkout() {
    setError('')
    setPreparedLink('')
    setPreparedMessage('')
    if (!selectedLines.length) {
      setError('Select at least one product before checkout.')
      return
    }
    if (!customer) {
      setError('Please sign in again.')
      return
    }
    if (!customer.name || !customer.phone || !customer.whatsappNumber || !customer.country || !customer.address || !customer.city || !customer.state) {
      setError('Complete your profile, WhatsApp number and delivery details before checkout.')
      return
    }
    if (!isSupabaseConfigured) {
      setError('Supabase setup is required to save a real order request.')
      return
    }

    // Reserve a tab immediately in the click handler so mobile popup blockers
    // do not block the WhatsApp handoff after the network request completes.
    const whatsappWindow = window.open('about:blank', '_blank')
    setBusy(true)
    const profile = await updateCustomer({
      name: customer.name,
      phone: customer.phone,
      whatsappNumber: customer.whatsappNumber,
      country: customer.country,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      deliveryInstructions: customer.deliveryInstructions,
    })
    if (!profile.ok) {
      whatsappWindow?.close()
      setBusy(false)
      setError(profile.message)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      whatsappWindow?.close()
      setBusy(false)
      setError('Secure checkout is unavailable.')
      return
    }
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (!token) {
      whatsappWindow?.close()
      setBusy(false)
      setError('Please sign in again.')
      return
    }

    try {
      const response = await fetch('/api/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          requestKey,
          customerName: customer.name,
          customerPhone: customer.phone,
          customerWhatsapp: customer.whatsappNumber,
          customerEmail: customer.email,
          country: customer.country,
          address: customer.address,
          city: customer.city,
          state: customer.state,
          deliveryInstructions: customer.deliveryInstructions,
          items: selectedLines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            ...(line.size ? { size: line.size } : {}),
            ...(line.style ? { style: line.style } : {}),
          })),
        }),
      })
      const result = await response.json().catch(() => ({ message: 'Order submission failed' }))
      if (!response.ok) {
        whatsappWindow?.close()
        setError(result.message || 'Order submission failed')
        setBusy(false)
        return
      }

      const message = orderRequestMessage({
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        customerWhatsapp: customer.whatsappNumber,
        orderRef: result.reference,
        country: customer.country,
        state: customer.state,
        city: customer.city,
        address: customer.address,
        deliveryInstructions: customer.deliveryInstructions,
        items: selectedLines.map((line) => ({
          name: line.product.name,
          quantity: line.quantity,
          unitPrice: line.product.price,
          subtotal: line.lineTotal,
        })),
        total: result.total,
      })
      const storeNumber = storeSettings.whatsappNumber || '+2349134320637'
      const link = whatsappLink(storeNumber, message)
      setPreparedMessage(message)
      setPreparedLink(link)
      selectedLines.forEach((line) => removeLine(line.key))
      if (whatsappWindow) {
        whatsappWindow.location.href = link
        await navigate({ to: '/shop/checkout-success', search: { ref: result.reference } })
      } else {
        setError('Your order is saved. Your browser blocked the WhatsApp tab; tap “Open WhatsApp” below to send your order.')
      }
    } catch {
      whatsappWindow?.close()
      setError('Order submission failed due to a connection problem. Please check My Orders before retrying.')
    } finally {
      setBusy(false)
    }
  }

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(preparedMessage)
      notify('Message copied')
    } catch {
      setError('Copying was blocked. Open the WhatsApp link instead.')
    }
  }

  const allSelected = cartLines.length > 0 && selectedLines.length === cartLines.length

  return (
    <div>
      <header>
        <p className="eyebrow">Billing selection</p>
        <h1 className="display mt-2 text-5xl">Choose your products</h1>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_22rem]">
        <section className="space-y-3" aria-label="Billing products">
          <label className="glass flex items-center gap-3 p-4 text-sm font-bold">
            <input type="checkbox" checked={allSelected} onChange={(event) => toggleAll(event.target.checked)} />
            Select All
          </label>
          {cartLines.map((line) => (
            <article key={line.key} className="glass grid grid-cols-[5.25rem_1fr] gap-3 p-3 sm:grid-cols-[7rem_1fr_auto] sm:p-4">
              <div className="glass h-28 w-full overflow-hidden rounded-xl p-1 sm:h-32">
                <Photo src={line.product.images[0]} alt={line.product.name} widths={[224]} sizes="112px" ratio={7 / 8} position="top" className="rounded-lg" />
              </div>
              <div className="min-w-0">
                <label className="flex items-start gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={!!selected[line.key]}
                    onChange={(event) => setSelected((current) => ({ ...current, [line.key]: event.target.checked }))}
                    className="mt-1"
                  />
                  <span>{line.product.name}</span>
                </label>
                <p className="mt-2 text-xs text-muted">Unit price: {formatNaira(line.product.price)}</p>
                <p className="mt-1 text-sm font-bold">Subtotal: {formatNaira(line.lineTotal)}</p>
                {selected[line.key] && (
                  <div className="mt-3 flex items-center gap-2">
                    <button type="button" className="icon-btn !h-8 !w-8" aria-label={`Decrease ${line.product.name} quantity`} disabled={line.quantity <= 1} onClick={() => setQuantity(line.key, line.quantity - 1)}>
                      <Minus size={14} />
                    </button>
                    <span className="text-sm font-bold">{line.quantity}</span>
                    <button type="button" className="icon-btn !h-8 !w-8" aria-label={`Increase ${line.product.name} quantity`} disabled={line.quantity >= 20} onClick={() => setQuantity(line.key, line.quantity + 1)}>
                      <Plus size={14} />
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))}
        </section>

        <aside className="glass h-fit p-5 sm:p-6 lg:sticky lg:top-28">
          <p className="eyebrow">Billing total</p>
          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between text-muted"><dt>{selectedLines.length} selected</dt><dd>{formatNaira(selectedSubtotal)}</dd></div>
            <div className="flex justify-between text-muted"><dt>Delivery</dt><dd>Discuss via WhatsApp</dd></div>
            <div className="hairline my-3" />
            <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatNaira(selectedSubtotal)}</dd></div>
          </dl>
          {error && <p role="alert" className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm text-rose-400">{error}</p>}
          {preparedLink && (
            <div className="mt-4 space-y-2">
              <a href={preparedLink} target="_blank" rel="noreferrer" className="btn btn-glass w-full"><MessageCircle size={17} /> Open WhatsApp again</a>
              <button type="button" className="btn btn-glass w-full" onClick={copyMessage}><Copy size={16} /> Copy prepared message</button>
            </div>
          )}
          <button type="button" className="btn btn-primary mt-6 w-full" disabled={busy || catalogueLoading || !selectedLines.length} onClick={checkout}>
            {busy ? <Loader2 size={18} className="animate-spin" /> : <MessageCircle size={18} />}
            {busy ? 'Saving order…' : 'CHECKOUT VIA WHATSAPP'}
          </button>
        </aside>
      </div>
    </div>
  )
}
