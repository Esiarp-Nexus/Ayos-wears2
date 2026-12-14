import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Field } from '@/components/AuthShell'
import { Link } from '@tanstack/react-router'
import { Users } from 'lucide-react'
import { seo } from '@/lib/seo'
import { storeSettings } from '@/data/fixtures'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/settings')({
  head: () => seo({ title: 'Store Settings', description: 'Configure AYO’S WEARS store settings.', path: '/admin/settings', noindex: true }),
  component: AdminSettings,
})

function AdminSettings() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [values, setValues] = useState({
    storeName: storeSettings.storeName,
    whatsappNumber: isPreviewMode ? '+2349134320637' : '+2349134320637',
    deliveryFee: isPreviewMode ? storeSettings.deliveryFee : 0,
    contactEmail: isPreviewMode ? storeSettings.contactEmail : '',
    contactPhone: isPreviewMode ? storeSettings.contactPhone : '',
  })

  useEffect(() => {
    if (!isSupabaseConfigured) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle().then(({ data, error }) => {
      if (error) {
        setMessage(`Settings could not be loaded: ${error.message}`)
        return
      }
      if (!data) return
      setValues({
        storeName: data.store_name || storeSettings.storeName,
        whatsappNumber: data.whatsapp_number || '+2349134320637',
        deliveryFee: data.delivery_fee || 0,
        contactEmail: data.contact_email || '',
        contactPhone: data.contact_phone || '',
      })
    })
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setMessage('')
    const form = new FormData(event.currentTarget)
    const deliveryFee = Number(form.get('deliveryFee'))
    const whatsappNumber = String(form.get('whatsappNumber') ?? '').trim()
    if (!Number.isSafeInteger(deliveryFee) || deliveryFee < 0) {
      setBusy(false)
      setMessage('Delivery fee must be a non-negative whole number.')
      return
    }
    if (!/^\+?\d[\d\s()-]{9,23}$/.test(whatsappNumber)) {
      setBusy(false)
      setMessage('Enter a valid WhatsApp number.')
      return
    }
    if (!isSupabaseConfigured) {
      setBusy(false)
      setMessage('Preview mode: settings are not persisted without Supabase.')
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      setBusy(false)
      setMessage('Supabase is unavailable.')
      return
    }
    const { error } = await supabase.from('store_settings').upsert({
      id: 1,
      store_name: String(form.get('storeName') ?? ''),
      whatsapp_number: whatsappNumber,
      delivery_fee: deliveryFee,
      contact_email: String(form.get('contactEmail') ?? ''),
      contact_phone: String(form.get('contactPhone') ?? ''),
      updated_at: new Date().toISOString(),
    })
    setBusy(false)
    setMessage(error ? error.message : 'Settings saved.')
  }

  return (
    <div>
      <header><p className="eyebrow">Configuration</p><h1 className="display mt-2 text-5xl">Settings</h1></header>
      <Link to="/admin/brand" className="glass glass-hover mt-6 flex items-center gap-3 p-4"><span className="icon-btn"><Users size={18}/></span><span className="flex-1"><span className="block font-semibold">Founder & Team Profiles</span><span className="mt-1 block text-xs text-muted">Manage the public founder story and team members.</span></span><span className="text-accent">Manage →</span></Link>
      <form key={JSON.stringify(values)} onSubmit={submit} className="glass mt-6 p-5 sm:p-7">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Store name" id="storeName" defaultValue={values.storeName} />
          <Field label="Delivery fee (₦)" id="deliveryFee" type="number" min={0} step={1} defaultValue={values.deliveryFee} />
          <Field label="WhatsApp number" id="whatsappNumber" type="tel" defaultValue={values.whatsappNumber} placeholder="+234..." />
          <Field label="Contact email" id="contactEmail" type="email" defaultValue={values.contactEmail} />
          <Field label="Contact phone" id="contactPhone" type="tel" defaultValue={values.contactPhone} />
        </div>
        {message && <p role="status" className="mt-4 rounded-xl border border-line px-4 py-3 text-sm">{message}</p>}
        <button type="submit" className="btn btn-primary mt-6" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </div>
  )
}
