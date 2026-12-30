import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  announcements as fixtureAnnouncements,
  categories as fixtureCategories,
  getProduct,
  products as fixtureProducts,
  sampleNotifications,
  storeSettings as fixtureSettings,
  type Announcement,
  type Category,
  type Notification,
  type Product,
} from '@/data/fixtures'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured, setCustomerAuthPersistence } from '@/lib/supabase'
import { authRedirectUrl } from '@/lib/seo'

export interface CartLine {
  key: string
  productId: string
  quantity: number
  size?: string
  style?: string
}

export interface Customer {
  id?: string
  name: string
  email: string
  phone: string
  whatsappNumber: string
  country: string
  address: string
  city: string
  state: string
  deliveryInstructions: string
}

export interface AuthResult {
  ok: boolean
  message: string
}

interface PersistedState {
  cart: CartLine[]
  wishlist: string[]
  customer: Customer | null
  readNotifications: string[]
}

const STORAGE_KEY = 'ayos-store-v1'
const EMPTY: PersistedState = { cart: [], wishlist: [], customer: null, readNotifications: [] }
type NotificationRecord = Notification & { customerId?: string | null }
const emptyLiveSettings = {
  ...fixtureSettings,
  whatsappNumber: '+2349134320637',
  deliveryFee: 0,
  contactEmail: '',
  contactPhone: '',
}

type Toast = { id: number; message: string; tone: 'success' | 'info' | 'error' }

interface StoreValue extends PersistedState {
  isAdministrator: boolean
  hydrated: boolean
  catalogueLoading: boolean
  catalogueError: string
  notificationsLoading: boolean
  notificationsError: string
  refreshStorefront: () => Promise<void>
  products: Product[]
  categories: Category[]
  announcements: Announcement[]
  storeSettings: typeof fixtureSettings
  cartCount: number
  cartLines: Array<CartLine & { product: Product; lineTotal: number }>
  subtotal: number
  deliveryFee: number
  total: number
  notifications: Array<Notification & { read: boolean }>
  unreadCount: number
  addToCart: (productId: string, opts?: { size?: string; style?: string; quantity?: number }) => void
  setQuantity: (key: string, quantity: number) => void
  removeLine: (key: string) => void
  clearCart: () => void
  toggleWishlist: (productId: string) => void
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<AuthResult>
  register: (customer: { name: string; email: string; phone: string; password: string }) => Promise<AuthResult>
  resetPassword: (email: string) => Promise<AuthResult>
  updatePassword: (password: string) => Promise<AuthResult>
  updateCustomer: (patch: Partial<Customer>) => Promise<AuthResult>
  signOut: () => Promise<void>
  markAllRead: () => Promise<void>
  toasts: Toast[]
  notify: (message: string, tone?: Toast['tone']) => void
}

const StoreContext = createContext<StoreValue | null>(null)

const lineKey = (productId: string, size?: string, style?: string) => [productId, size ?? '', style ?? ''].join('|')

async function loadStorefront() {
  const supabase = getSupabaseClient()
  if (!supabase) throw new Error('Supabase is unavailable.')

  const [categoryResult, productResult, settingsResult, announcementResult] = await Promise.all([
    supabase.from('categories').select('id, slug, name, collection, image, blurb').order('name'),
    supabase.from('products').select('id, slug, name, category_id, price, description, details, sizes, styles, available, featured, new_arrival, popular, created_at, product_images(path, sort_order)').order('created_at', { ascending: false }),
    supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
    supabase.from('announcements').select('id, text').eq('published', true).order('created_at', { ascending: false }),
  ])
  const error = categoryResult.error || productResult.error || settingsResult.error || announcementResult.error
  if (error) throw error

  const mappedCategories: Category[] = (categoryResult.data || []).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    collection: row.collection as Category['collection'],
    image: row.image || '/img/hero.png',
    blurb: row.blurb || '',
  }))
  const mappedProducts: Product[] = (productResult.data || []).map((row) => {
    const images = (row.product_images as Array<{ path: string; sort_order: number }> | null) || []
    const mappedImages = [...images]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((image) => supabase.storage.from('product-images').getPublicUrl(image.path).data.publicUrl)
      .filter(Boolean)
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      categoryId: row.category_id || '',
      price: row.price,
      images: mappedImages.length ? mappedImages : ['/img/hero.png'],
      description: row.description || '',
      details: row.details || [],
      sizes: row.sizes || [],
      styles: row.styles || [],
      available: row.available,
      featured: row.featured,
      newArrival: row.new_arrival,
      popular: row.popular,
      createdAt: row.created_at,
    }
  })

  let mappedSettings = emptyLiveSettings
  if (settingsResult.data) {
    mappedSettings = {
      ...emptyLiveSettings,
      storeName: settingsResult.data.store_name || emptyLiveSettings.storeName,
      whatsappNumber: settingsResult.data.whatsapp_number || '+2349134320637',
      deliveryFee: settingsResult.data.delivery_fee ?? emptyLiveSettings.deliveryFee,
      contactEmail: settingsResult.data.contact_email || '',
      contactPhone: settingsResult.data.contact_phone || '',
      banner: { ...emptyLiveSettings.banner, ...(settingsResult.data.banner as Partial<typeof emptyLiveSettings.banner>) },
    }
  }

  return {
    categories: mappedCategories,
    products: mappedProducts,
    announcements: (announcementResult.data || []).map((row) => ({ id: row.id, text: row.text })),
    storeSettings: mappedSettings,
  }
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(EMPTY)
  const [isAdministrator, setIsAdministrator] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [catalogueLoading, setCatalogueLoading] = useState(isSupabaseConfigured)
  const [catalogueError, setCatalogueError] = useState('')
  const [products, setProducts] = useState(isPreviewMode ? fixtureProducts : [])
  const [categories, setCategories] = useState(isPreviewMode ? fixtureCategories : [])
  const [announcements, setAnnouncements] = useState(isPreviewMode ? fixtureAnnouncements : [])
  const [storeSettings, setStoreSettings] = useState(isPreviewMode ? fixtureSettings : emptyLiveSettings)
  const [notificationRecords, setNotificationRecords] = useState<NotificationRecord[]>(isPreviewMode ? sampleNotifications : [])
  const [notificationsLoading, setNotificationsLoading] = useState(isSupabaseConfigured)
  const [notificationsError, setNotificationsError] = useState('')
  const toastId = useRef(0)

  const refreshStorefront = useCallback(async () => {
    if (!isSupabaseConfigured) return
    setCatalogueLoading(true)
    try {
      const storefront = await loadStorefront()
      setCategories(storefront.categories)
      setProducts(storefront.products)
      setAnnouncements(storefront.announcements)
      setStoreSettings(storefront.storeSettings)
      setCatalogueError('')
    } catch (error) {
      console.error('Failed to load storefront data:', error)
      setCatalogueError('Storefront data could not be loaded. Please try again later.')
    } finally {
      setCatalogueLoading(false)
    }
  }, [])

  // Load persisted preview state, then replace it with the authenticated
  // Supabase session and profile when Supabase is configured.
  useEffect(() => {
    let active = true
    const supabase = getSupabaseClient()
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const saved = JSON.parse(raw) as PersistedState
        setState({ ...EMPTY, ...saved, customer: isPreviewMode ? saved.customer : null })
      }
    } catch {
      setState(EMPTY)
    }

    if (!supabase) {
      setHydrated(true)
      setCatalogueLoading(false)
      if (!isPreviewMode) setCatalogueError('Secure storefront data is unavailable until Supabase is configured.')
      return () => {
        active = false
      }
    }

    void refreshStorefront()

    const loadSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()
        if (error) {
          if (active) {
            setIsAdministrator(false)
            setState((s) => ({ ...s, customer: null }))
            setNotificationsLoading(false)
            setNotificationsError('Your account session could not be verified.')
            setHydrated(true)
          }
          return
        }
        const session = data.session
        if (!active) return
        if (!session) {
          setIsAdministrator(false)
          setState((s) => ({ ...s, customer: null }))
          setNotificationRecords([])
          setNotificationsLoading(false)
          setHydrated(true)
          return
        }

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('full_name, phone, whatsapp_number, country, address, city, state, delivery_instructions, role')
          .eq('id', session.user.id)
          .maybeSingle()

        if (!active) return
        if (profileError || !profile) {
          setIsAdministrator(false)
          setState((s) => ({ ...s, customer: null }))
          setNotificationRecords([])
          setNotificationsLoading(false)
          setHydrated(true)
          return
        }
        if (profile.role === 'administrator') {
          setIsAdministrator(true)
          setState((s) => ({ ...s, customer: null }))
          setNotificationRecords([])
          setNotificationsLoading(false)
          setHydrated(true)
          return
        }
        if (profile.role !== 'customer') {
          setIsAdministrator(false)
          setState((s) => ({ ...s, customer: null }))
          setNotificationRecords([])
          setNotificationsLoading(false)
          setHydrated(true)
          return
        }
        setIsAdministrator(false)
        setState((s) => ({
          ...s,
          customer: {
            id: session.user.id,
            name: profile.full_name || session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'Customer',
            email: session.user.email || '',
            phone: profile.phone || session.user.user_metadata?.phone || '',
            whatsappNumber: profile.whatsapp_number || profile.phone || '',
            country: profile.country || '',
            address: profile.address || '',
            city: profile.city || '',
            state: profile.state || '',
            deliveryInstructions: profile.delivery_instructions || '',
          },
        }))

        const [{ data: cartRows }, { data: wishlistRows }] = await Promise.all([
          supabase.from('cart_items').select('product_id, quantity, size, style').eq('customer_id', session.user.id),
          supabase.from('wishlist_items').select('product_id').eq('customer_id', session.user.id),
        ])
        if (active) {
          setState((s) => ({
            ...s,
            cart: (cartRows || []).map((row) => ({
              key: lineKey(row.product_id, row.size || undefined, row.style || undefined),
              productId: row.product_id,
              quantity: row.quantity,
              ...(row.size ? { size: row.size } : {}),
              ...(row.style ? { style: row.style } : {}),
            })),
            wishlist: (wishlistRows || []).map((row) => row.product_id),
          }))
        }

        try {
          const { data: notificationData, error: notificationLoadError } = await supabase
            .from('notifications')
            .select('id, customer_id, kind, title, body, link, read, created_at')
            .or(`customer_id.is.null,customer_id.eq.${session.user.id}`)
            .order('created_at', { ascending: false })
            .limit(50)
          if (!active) return
          if (notificationLoadError) {
            setNotificationRecords([])
            setNotificationsError('Notifications could not be loaded.')
          } else {
            setNotificationRecords((notificationData || []).map((row) => ({
              id: row.id,
              customerId: row.customer_id,
              kind: row.kind as Notification['kind'],
              title: row.title,
              body: row.body,
              link: row.link,
              read: row.read,
              createdAt: row.created_at,
            })))
            setNotificationsError('')
          }
        } catch {
          setNotificationRecords([])
          setNotificationsError('Notifications could not be loaded.')
        }
        setNotificationsLoading(false)
        setHydrated(true)
      } catch {
        if (!active) return
        setIsAdministrator(false)
        setState((s) => ({ ...s, customer: null }))
        setNotificationRecords([])
        setNotificationsLoading(false)
        setNotificationsError('Your account session could not be verified.')
        setHydrated(true)
      }
    }

    setTimeout(() => void loadSession(), 0)
    const { data: subscription } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) {
        setIsAdministrator(false)
        setState((s) => ({ ...s, customer: null }))
        setNotificationRecords([])
        setNotificationsLoading(false)
        return
      }
      if (event === 'SIGNED_IN' || event === 'PASSWORD_RECOVERY') setHydrated(false)
      setTimeout(() => {
        if (active) void loadSession()
      }, 0)
    })
    const onStorefrontUpdated = (event: StorageEvent) => {
      if (event.key === 'ayos-storefront-updated') void refreshStorefront()
    }
    window.addEventListener('storage', onStorefrontUpdated)

    return () => {
      active = false
      window.removeEventListener('storage', onStorefrontUpdated)
      subscription.subscription.unsubscribe()
    }
  }, [refreshStorefront])

  useEffect(() => {
    if (!hydrated) return
    try {
      const persisted = getSupabaseClient() ? { ...state, customer: null } : state
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    } catch {
      /* storage full or blocked */
    }
  }, [state, hydrated])

  useEffect(() => {
    if (!hydrated || !state.customer?.id) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    const customerId = state.customer.id
    void (async () => {
      const { error: deleteError } = await supabase
        .from('cart_items')
        .delete()
        .eq('customer_id', customerId)
      if (deleteError) {
        console.error('Failed to replace the persisted customer cart:', deleteError)
        return
      }
      if (!state.cart.length) return
      const { error } = await supabase.from('cart_items').upsert(
        state.cart.map((line) => ({
          customer_id: customerId,
          product_id: line.productId,
          quantity: line.quantity,
          size: line.size || '',
          style: line.style || '',
        })),
        { onConflict: 'customer_id,product_id,size,style' },
      )
      if (error) console.error('Failed to persist the customer cart:', error)
    })()
  }, [state.cart, state.customer?.id, hydrated])

  useEffect(() => {
    if (!hydrated || !state.customer?.id) return
    const supabase = getSupabaseClient()
    if (!supabase) return
    const customerId = state.customer.id
    void (async () => {
      const { error: deleteError } = await supabase.from('wishlist_items').delete().eq('customer_id', customerId)
      if (deleteError) {
        console.error('Failed to replace the customer wishlist:', deleteError)
        return
      }
      if (!state.wishlist.length) return
      const { error } = await supabase.from('wishlist_items').insert(
        state.wishlist.map((productId) => ({ customer_id: customerId, product_id: productId })),
      )
      if (error) console.error('Failed to persist the customer wishlist:', error)
    })()
  }, [state.wishlist, state.customer?.id, hydrated])

  const notify = useCallback((message: string, tone: Toast['tone'] = 'success') => {
    const id = ++toastId.current
    setToasts((t) => [...t, { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const refreshStorefrontAndBroadcast = useCallback(async () => {
    await refreshStorefront()
    try {
      localStorage.setItem('ayos-storefront-updated', String(Date.now()))
    } catch {
      // Storage may be disabled; the current tab has still refreshed.
    }
  }, [refreshStorefront])

  const addToCart: StoreValue['addToCart'] = useCallback((productId, opts = {}) => {
    const key = lineKey(productId, opts.size, opts.style)
    setState((s) => {
      const existing = s.cart.find((l) => l.key === key)
      const cart = existing
        ? s.cart.map((l) => (l.key === key ? { ...l, quantity: Math.min(l.quantity + (opts.quantity ?? 1), 20) } : l))
        : [...s.cart, { key, productId, quantity: opts.quantity ?? 1, size: opts.size, style: opts.style }]
      return { ...s, cart }
    })
  }, [])

  const setQuantity = useCallback((key: string, quantity: number) => {
    setState((s) => ({
      ...s,
      cart: quantity <= 0 ? s.cart.filter((l) => l.key !== key) : s.cart.map((l) => (l.key === key ? { ...l, quantity: Math.min(quantity, 20) } : l)),
    }))
  }, [])

  const removeLine = useCallback((key: string) => setState((s) => ({ ...s, cart: s.cart.filter((l) => l.key !== key) })), [])
  const clearCart = useCallback(() => setState((s) => ({ ...s, cart: [] })), [])

  const toggleWishlist = useCallback((productId: string) => {
    setState((s) => ({
      ...s,
      wishlist: s.wishlist.includes(productId) ? s.wishlist.filter((id) => id !== productId) : [...s.wishlist, productId],
    }))
  }, [])

  const signIn: StoreValue['signIn'] = useCallback(async (email, password, rememberMe = false) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      if (!isPreviewMode) return { ok: false, message: 'Customer accounts are unavailable. Configure Supabase before signing in.' }
      setState((s) => ({
        ...s,
        customer: {
          name: s.customer?.name || email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (m) => m.toUpperCase()),
          email,
          phone: s.customer?.phone || '',
          whatsappNumber: s.customer?.whatsappNumber || '',
          country: s.customer?.country || '',
          address: s.customer?.address || '',
          city: s.customer?.city || '',
          state: s.customer?.state || '',
          deliveryInstructions: s.customer?.deliveryInstructions || '',
        },
      }))
      return { ok: true, message: 'Signed in in preview mode' }
    }

    setCustomerAuthPersistence(rememberMe)
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return { ok: false, message: error.message }

    const user = data.user
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('full_name, phone, whatsapp_number, country, address, city, state, delivery_instructions, role')
      .eq('id', user.id)
      .maybeSingle()

    if (profileError || !profile || profile.role !== 'customer') {
      await supabase.auth.signOut()
      return { ok: false, message: profileError ? 'Customer profile could not be verified.' : 'This account is not authorized for customer access.' }
    }

    setState((s) => ({
      ...s,
      customer: {
        id: user.id,
        name: profile?.full_name || user.user_metadata?.full_name || email.split('@')[0],
        email: user.email || email,
        phone: profile?.phone || '',
        whatsappNumber: profile?.whatsapp_number || profile?.phone || '',
        country: profile?.country || '',
        address: profile?.address || '',
        city: profile?.city || '',
        state: profile?.state || '',
        deliveryInstructions: profile?.delivery_instructions || '',
      },
    }))
    return { ok: true, message: 'Signed in' }
  }, [])

  const register: StoreValue['register'] = useCallback(async ({ name, email, phone, password }) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      if (!isPreviewMode) return { ok: false, message: 'Customer registration is unavailable. Configure Supabase first.' }
      setState((s) => ({
        ...s,
        customer: {
          name,
          email,
          phone,
          whatsappNumber: phone,
          country: '',
          address: '',
          city: '',
          state: '',
          deliveryInstructions: '',
        },
      }))
      return { ok: true, message: 'Account created in preview mode' }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: name, phone },
        emailRedirectTo: authRedirectUrl('/auth/callback?next=/shop'),
      },
    })
    if (error) return { ok: false, message: error.message }

    if (!data.session) {
      return { ok: true, message: 'Check your email to confirm your account before signing in.' }
    }

    setState((s) => ({
      ...s,
      customer: {
        id: data.user?.id,
        name,
        email,
        phone,
        whatsappNumber: phone,
        country: '',
        address: '',
        city: '',
        state: '',
        deliveryInstructions: '',
      },
    }))
    return { ok: true, message: 'Account created' }
  }, [])

  const resetPassword: StoreValue['resetPassword'] = useCallback(async (email) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, message: 'Password reset requires a configured Supabase project.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: authRedirectUrl('/auth/callback?next=/reset-password'),
    })
    return error ? { ok: false, message: error.message } : { ok: true, message: 'Check your email for the secure reset link.' }
  }, [])

  const updatePassword: StoreValue['updatePassword'] = useCallback(async (password) => {
    const supabase = getSupabaseClient()
    if (!supabase) return { ok: false, message: 'Password updates require Supabase configuration.' }
    const { error } = await supabase.auth.updateUser({ password })
    return error ? { ok: false, message: error.message } : { ok: true, message: 'Password updated' }
  }, [])

  const updateCustomer: StoreValue['updateCustomer'] = useCallback(async (patch) => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      if (!isPreviewMode) return { ok: false, message: 'Profile updates require a configured Supabase project.' }
      setState((s) => (s.customer ? { ...s, customer: { ...s.customer, ...patch } } : s))
      return { ok: true, message: 'Profile updated in preview mode' }
    }

    const { data: sessionData } = await supabase.auth.getSession()
    const user = sessionData.session?.user
    if (!user) return { ok: false, message: 'Please sign in again.' }

    const { error } = await supabase
      .from('profiles')
      .update({
        ...(patch.name !== undefined ? { full_name: patch.name } : {}),
        ...(patch.phone !== undefined ? { phone: patch.phone } : {}),
        ...(patch.whatsappNumber !== undefined ? { whatsapp_number: patch.whatsappNumber } : {}),
        ...(patch.country !== undefined ? { country: patch.country } : {}),
        ...(patch.address !== undefined ? { address: patch.address } : {}),
        ...(patch.city !== undefined ? { city: patch.city } : {}),
        ...(patch.state !== undefined ? { state: patch.state } : {}),
        ...(patch.deliveryInstructions !== undefined ? { delivery_instructions: patch.deliveryInstructions } : {}),
      })
      .eq('id', user.id)
    if (error) return { ok: false, message: error.message }
    setState((s) => (s.customer ? { ...s, customer: { ...s.customer, ...patch } } : s))
    return { ok: true, message: 'Profile updated' }
  }, [])

  const signOut: StoreValue['signOut'] = useCallback(async () => {
    const supabase = getSupabaseClient()
    if (supabase) await supabase.auth.signOut()
    setState((s) => ({ ...s, customer: null }))
  }, [])
  const markAllRead = useCallback(async () => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      setState((s) => ({ ...s, readNotifications: sampleNotifications.map((notification) => notification.id) }))
      setNotificationRecords((current) => current.map((notification) => ({ ...notification, read: true })))
      return
    }

    const { data, error: sessionError } = await supabase.auth.getSession()
    const user = data.session?.user
    if (sessionError || !user) {
      const message = 'Please sign in again to update notifications.'
      setNotificationsError(message)
      notify(message, 'error')
      return
    }
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('customer_id', user.id)
      .eq('read', false)
    if (error) {
      const message = 'Notifications could not be marked as read.'
      setNotificationsError(message)
      notify(message, 'error')
      return
    }
    setNotificationRecords((current) => current.map((notification) =>
      notification.customerId === user.id ? { ...notification, read: true } : notification))
  }, [notify])

  const value = useMemo<StoreValue>(() => {
    const cartLines = state.cart.flatMap((l) => {
      const product = products.find((candidate) => candidate.id === l.productId) || (isPreviewMode ? getProduct(l.productId) : undefined)
      return product ? [{ ...l, product, lineTotal: product.price * l.quantity }] : []
    })
    const subtotal = cartLines.reduce((sum, l) => sum + l.lineTotal, 0)
    const deliveryFee = cartLines.length ? storeSettings.deliveryFee : 0
    const notifications = notificationRecords.map((notification) => ({
      ...notification,
      read: notification.read || state.readNotifications.includes(notification.id),
    }))
    return {
      ...state,
      isAdministrator,
      hydrated,
      catalogueLoading,
      catalogueError,
      notificationsLoading,
      notificationsError,
      refreshStorefront: refreshStorefrontAndBroadcast,
      products,
      categories,
      announcements,
      storeSettings,
      cartLines,
      cartCount: cartLines.reduce((n, l) => n + l.quantity, 0),
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      addToCart,
      setQuantity,
      removeLine,
      clearCart,
      toggleWishlist,
      signIn,
      register,
      resetPassword,
      updatePassword,
      updateCustomer,
      signOut,
      markAllRead,
      toasts,
      notify,
    }
  }, [state, isAdministrator, hydrated, catalogueLoading, catalogueError, notificationsLoading, notificationsError, products, categories, announcements, storeSettings, notificationRecords, toasts, addToCart, setQuantity, removeLine, clearCart, toggleWishlist, signIn, register, resetPassword, updatePassword, updateCustomer, signOut, markAllRead, notify, refreshStorefrontAndBroadcast])

  return (
    <StoreContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-8">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`glass glass-strong animate-pop pointer-events-auto rounded-full px-5 py-3 text-sm font-semibold ${t.tone === 'error' ? 'text-red-400' : ''}`}
          >
            {t.tone === 'success' ? '✓ ' : ''}
            {t.message}
          </div>
        ))}
      </div>
    </StoreContext.Provider>
  )
}

export function useStore() {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
