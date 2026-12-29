import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Bell, BellOff, KeyRound, LogOut, Moon, Sun } from 'lucide-react'
import { ThemeToggle } from '@/components/Brand'
import { Field } from '@/components/AuthShell'
import { useTheme } from '@/lib/theme'
import { useStore } from '@/lib/store'
import { seo } from '@/lib/seo'
import { getSupabaseClient } from '@/lib/supabase'
import { disableCustomerPushNotifications, enableCustomerPushNotifications, hasCustomerPushSubscription, supportsPushNotifications } from '@/lib/push-notifications'

export const Route = createFileRoute('/shop/settings')({
  head: () => seo({ title: 'Account Settings', description: 'Manage your AYO’S WEARS account preferences and security.', path: '/shop/settings', noindex: true }),
  component: CustomerSettings,
})
function CustomerSettings() {
  const {theme}=useTheme()
  const {updatePassword,signOut,notify}=useStore()
  const navigate=useNavigate()
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  async function changePassword(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault()
    const form=new FormData(event.currentTarget)
    const password=String(form.get('password')||'')
    const confirm=String(form.get('confirm')||'')
    if(password.length<8){setError('Your new password must contain at least 8 characters.');return}
    if(password!==confirm){setError('The passwords do not match.');return}
    setBusy(true);setError('');setMessage('')
    const result=await updatePassword(password)
    setBusy(false)
    if(!result.ok){setError(result.message);return}
    event.currentTarget.reset()
    setMessage('Your password has been updated.')
    notify('Password updated successfully')
  }
  async function logout(){await signOut();await navigate({to:'/'})}
  return <div className="mx-auto max-w-3xl pb-12">
    <header><p className="eyebrow">Your preferences</p><h1 className="display mt-2 text-5xl">Settings</h1><p className="mt-2 text-sm text-muted">Manage the details and security of your account.</p></header>
    <section className="glass mt-6 flex items-center justify-between gap-4 p-5"><div className="flex items-center gap-3"><span className="icon-btn">{theme==='dark'?<Moon size={18}/>:<Sun size={18}/>}</span><div><p className="font-semibold">Appearance</p><p className="text-xs text-muted">Choose the look of your boutique.</p></div></div><ThemeToggle/></section>
    <PushNotificationsCard />
    <section className="glass mt-4 p-5 sm:p-6"><div className="flex items-center gap-3"><KeyRound className="text-accent"/><div><h2 className="font-semibold">Change password</h2><p className="text-xs text-muted">Use a strong password you have not used elsewhere.</p></div></div><form onSubmit={changePassword} className="mt-5 space-y-4"><Field label="New password" id="password" name="password" type="password" autoComplete="new-password" required/><Field label="Confirm new password" id="confirm" name="confirm" type="password" autoComplete="new-password" required/>{error&&<p role="alert" className="text-sm text-rose-400">{error}</p>}{message&&<p role="status" className="text-sm text-emerald-500">{message}</p>}<button className="btn btn-primary" disabled={busy}>{busy?'Updating…':'Update password'}</button></form></section>
    <button type="button" onClick={logout} className="btn btn-glass mt-4 text-rose-400"><LogOut size={16}/> Sign out</button>
  </div>
}


function PushNotificationsCard() {
  const [supported, setSupported] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    const available = supportsPushNotifications()
    setSupported(available)
    if (available) {
      void hasCustomerPushSubscription().then((value) => {
        if (active) setEnabled(value)
      })
    }
    return () => { active = false }
  }, [])

  async function toggle() {
    const supabase = getSupabaseClient()
    if (!supabase) {
      setMessage('Notifications require an active customer account.')
      return
    }
    setBusy(true)
    setMessage('')
    try {
      if (enabled) {
        await disableCustomerPushNotifications(supabase)
        setEnabled(false)
        setMessage('Push notifications are turned off on this device.')
      } else {
        await enableCustomerPushNotifications(supabase)
        setEnabled(true)
        setMessage('You’re all set. We’ll notify you when new pieces arrive.')
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Notification settings could not be updated.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="glass mt-4 p-5 sm:p-6">
      <div className="flex items-center gap-3">
        <span className="icon-btn">{enabled ? <Bell size={18} /> : <BellOff size={18} />}</span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">Store notifications</h2>
          <p className="mt-1 text-xs text-muted">Get new arrivals and restock alerts on this device, even when the store is closed.</p>
        </div>
        <span className={`text-xs font-semibold ${enabled ? 'text-emerald-400' : 'text-muted'}`}>{enabled ? 'On' : 'Off'}</span>
      </div>
      {!supported && <p className="mt-4 text-sm text-muted">This browser does not support web push notifications. Try installing the store on a supported Android browser.</p>}
      {message && <p role="status" className="mt-4 text-sm text-muted">{message}</p>}
      {supported && (
        <button type="button" onClick={toggle} disabled={busy} className="btn btn-glass mt-4">
          {busy ? 'Updating…' : enabled ? 'Turn notifications off' : 'Enable notifications'}
        </button>
      )}
    </section>
  )
}
