import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Volume2, VolumeX } from 'lucide-react'
import { useLocation, useNavigate } from '@tanstack/react-router'
import { useStore } from '@/lib/store'

type SpeechResultEvent = {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string; confidence?: number }> & { isFinal: boolean }>
}
type SpeechErrorEvent = { error: string }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechResultEvent) => void) | null
  onerror: ((event: SpeechErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

const clean = (value: string) => value.toLowerCase()
  .replace(/[^a-z0-9\s-]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()

const containsAny = (value: string, words: string[]) => words.some((word) => value.includes(word))

export function VoiceAssistant() {
  const { customer, products, categories, addToCart } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const recognitionRef = useRef<Recognition | null>(null)
  const dataRef = useRef({ products, categories, addToCart })
  dataRef.current = { products, categories, addToCart }
  const activeRef = useRef(false)
  const routeRef = useRef(location.pathname)
  const handledRef = useRef('')
  const [isListening, setIsListening] = useState(false)
  const [isDocked, setIsDocked] = useState(false)
  const [voiceOutput, setVoiceOutput] = useState(true)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const longPressRef = useRef(false)

  useEffect(() => {
    routeRef.current = location.pathname
  }, [location.pathname])

  useEffect(() => {
    if (!customer || !navigator.mediaDevices?.getUserMedia) return

    const speechWindow = window as SpeechWindow
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    if (!SpeechRecognition) return

    let disposed = false
    let permissionStream: MediaStream | null = null

    const startRecognition = () => {
      if (disposed || !activeRef.current || !recognitionRef.current) return
      try { recognitionRef.current.start(); setIsListening(true) } catch { /* already listening */ }
    }

    const go = (path: string) => {
      void navigate({ to: path as never })
    }

    const openCatalogue = (term?: string, categorySlug?: string) => {
      void navigate({
        to: '/shop/catalogue',
        search: { q: term || undefined, cat: categorySlug || undefined },
      })
    }

    const findProduct = (phrase: string) => {
      const wanted = clean(phrase)
      const currentProducts = dataRef.current.products
      return currentProducts.find((product) => clean(product.name) === wanted)
        || currentProducts.find((product) => clean(product.name).includes(wanted) || wanted.includes(clean(product.name)))
    }

    const actOnSpeech = (spoken: string) => {
      const phrase = clean(spoken)
      if (!phrase || phrase === handledRef.current) return
      handledRef.current = phrase

      if (containsAny(phrase, ['scroll down', 'move down', 'go down a little', 'scroll lower'])) {
        window.scrollBy({ top: 220, behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['scroll up', 'move up', 'go up a little', 'scroll higher'])) {
        window.scrollBy({ top: -220, behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['scroll to the top', 'go to the top', 'top of the page'])) {
        window.scrollTo({ top: 0, behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['scroll to the bottom', 'go to the bottom', 'bottom of the page'])) {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['open my menu', 'open the menu', 'menu tab', 'show my menu', 'show the menu', 'go to my menu'])) {
        window.dispatchEvent(new CustomEvent('ayo:menu', { detail: { open: true } }))
        return
      }
      if (containsAny(phrase, ['close my menu', 'close the menu', 'hide the menu'])) {
        window.dispatchEvent(new CustomEvent('ayo:menu', { detail: { open: false } }))
        return
      }
      if (containsAny(phrase, ['go back', 'take me back', 'previous page', 'return to previous page'])) {
        window.history.back()
        return
      }
      if (containsAny(phrase, ['scroll down', 'move down', 'go down a little', 'down a little'])) {
        window.scrollBy({ top: Math.max(220, Math.round(window.innerHeight * 0.55)), behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['scroll up', 'move up', 'go up a little', 'up a little'])) {
        window.scrollBy({ top: -Math.max(220, Math.round(window.innerHeight * 0.55)), behavior: 'smooth' })
        return
      }
      if (containsAny(phrase, ['open my menu', 'open menu', 'show my menu', 'menu tab', 'go to my menu', 'open navigation'])) {
        window.dispatchEvent(new CustomEvent('ayo:voice-menu', { detail: { open: true } }))
        return
      }
      if (containsAny(phrase, ['close my menu', 'close menu', 'hide menu'])) {
        window.dispatchEvent(new CustomEvent('ayo:voice-menu', { detail: { open: false } }))
        return
      }
      if (containsAny(phrase, ['go back', 'take me back', 'previous page'])) {
        window.history.back()
        return
      }
      if (containsAny(phrase, ['stop listening', 'turn off voice', 'mute voice assistant'])) {
        activeRef.current = false
        recognitionRef.current?.stop()
        return
      }

      if (containsAny(phrase, ['my cart', 'shopping cart', 'shopping bag', 'basket', 'cart'])) {
        go('/shop/cart')
        return
      }
      if (containsAny(phrase, ['my order', 'my orders', 'order status', 'track my order', 'track order'])) {
        go('/shop/orders')
        return
      }
      if (containsAny(phrase, ['checkout', 'check out', 'make payment', 'pay for my order'])) {
        go('/shop/checkout')
        return
      }
      if (containsAny(phrase, ['my profile', 'profile', 'my account', 'account overview', 'my overview', 'overview', 'personal account'])) {
        go('/shop/profile')
        return
      }
      if (containsAny(phrase, ['founder', 'owner', 'who started', 'who owns', 'meet the person behind'])) {
        go('/shop/founder')
        return
      }
      if (containsAny(phrase, ['team', 'staff', 'people behind the brand', 'team members'])) {
        go('/shop/team')
        return
      }
      if (containsAny(phrase, ['settings', 'account settings', 'my settings', 'preferences'])) {
        go('/shop/settings')
        return
      }
      if (containsAny(phrase, ['notifications', 'my notifications', 'alerts', 'messages from the store'])) {
        go('/shop/notifications')
        return
      }
      if (containsAny(phrase, ['wishlist', 'wish list', 'saved products', 'saved items'])) {
        go('/shop/wishlist')
        return
      }
      if (containsAny(phrase, ['back to the shop', 'back to shop', 'go shopping', 'start shopping', 'browse the shop', 'show the shop', 'open the shop', 'shop home'])) {
        go('/shop/catalogue')
        return
      }
      if (containsAny(phrase, ['home page', 'homepage', 'go home', 'back home'])) {
        go('/shop')
        return
      }

      const addIntent = containsAny(phrase, ['add ', 'put ', 'include '])
        && containsAny(phrase, ['cart', 'basket', 'shopping bag'])
      if (addIntent) {
        const currentProductSlug = routeRef.current.split('/shop/product/')[1]?.split('/')[0]
        const namedProduct = dataRef.current.products.find((product) => {
          const productName = clean(product.name)
          return phrase.includes(productName) || productName.split(' ').filter(Boolean).length > 1
            && productName.split(' ').every((word) => phrase.includes(word))
        })
        const product = namedProduct || (containsAny(phrase, ['this', 'it', 'this item'])
          ? dataRef.current.products.find((item) => item.slug === currentProductSlug)
          : undefined)
        if (product?.available) {
          dataRef.current.addToCart(product.id, {
            ...(product.sizes[0] ? { size: product.sizes[0] } : {}),
            ...(product.styles[0] ? { style: product.styles[0] } : {}),
            quantity: 1,
          })
        }
        return
      }

      const category = dataRef.current.categories.find((item) => {
        const name = clean(item.name)
        const slug = clean(item.slug.replace(/-/g, ' '))
        return phrase.includes(name) || phrase.includes(slug) || phrase.includes(name.replace(/s$/, '')) || phrase.includes(slug.replace(/s$/, ''))
      })
      if (category) {
        openCatalogue(undefined, category.slug)
        return
      }

      const searchCue = containsAny(phrase, ['show me', 'let me see', 'i want to see', 'can i see', 'looking for', 'find me', 'search for', 'browse', 'take me to', 'open', 'go to', 'i need to see', 'i want to check', 'where is', 'where can i find'])
      if (searchCue) {
        const term = phrase
          .replace(/^(please )?/, '')
          .replace(/^(show me|show|let me see|i want to see|i would like to see|can i see|looking for|i am looking for|find me|search for|browse|take me to|open|go to|i need to see|i want to check|where is|where can i find) /, '')
          .replace(/^(the|some|a|an) /, '')
          .replace(/( please| for me)$/, '')
          .trim()
        if (term) {
          const product = findProduct(term)
          openCatalogue(product ? product.name : term)
        }
      }
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-NG'
    recognition.continuous = true
    recognition.interimResults = false
    recognition.maxAlternatives = 3
    recognition.onresult = (event) => {
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result?.isFinal) actOnSpeech(result[0]?.transcript || '')
      }
    }
    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        activeRef.current = false
        setIsListening(false)
      }
    }
    recognition.onend = () => { activeRef.current = false; setIsListening(false) }
    recognitionRef.current = recognition

    const handleToggle = async () => {
      if (activeRef.current) { activeRef.current = false; recognition.stop(); setIsListening(false); return }
      try {
        permissionStream = await navigator.mediaDevices.getUserMedia({ audio: true })
        permissionStream.getTracks().forEach((track) => track.stop())
        permissionStream = null
        if (disposed) return
        activeRef.current = true
        startRecognition()
      } catch { activeRef.current = false; setIsListening(false) }
    }
    const handleDockToggle = () => { void handleToggle() }
    const handleUndock = () => setIsDocked(false)
    window.addEventListener('ayo:voice-toggle', handleDockToggle)
    window.addEventListener('ayo:voice-undock', handleUndock)
    window.dispatchEvent(new CustomEvent('ayo:voice-docked', { detail: { docked: false } }))

    return () => {
      disposed = true
      activeRef.current = false
      permissionStream?.getTracks().forEach((track) => track.stop())
      window.removeEventListener('ayo:voice-toggle', handleDockToggle)
      window.removeEventListener('ayo:voice-undock', handleUndock)
      recognition.stop()
      recognitionRef.current = null
    }
  }, [customer?.id, navigate])

  if (!customer) return null

  const toggleListening = () => window.dispatchEvent(new CustomEvent('ayo:voice-toggle'))
  const beginHold = () => {
    longPressRef.current = false
    holdTimerRef.current = setTimeout(() => {
      longPressRef.current = true
      setIsDocked(true)
      window.dispatchEvent(new CustomEvent('ayo:voice-docked', { detail: { docked: true } }))
    }, 650)
  }
  const endHold = () => { if (holdTimerRef.current) clearTimeout(holdTimerRef.current) }

  return (
    <div className={isDocked ? 'hidden' : 'fixed bottom-24 right-3 z-[70] sm:bottom-6 sm:right-6'}>
      <div className="glass glass-strong flex items-center gap-2 rounded-full border border-white/15 px-3 py-2 shadow-xl" onPointerDown={beginHold} onPointerUp={endHold} onPointerLeave={endHold} onContextMenu={(event) => event.preventDefault()}>
        <div className="min-w-0 pr-1"><p className="text-xs font-bold">AYO Voice Assistant</p><p className="text-[0.65rem] text-muted">{isListening ? 'Listening…' : 'Tap the mic to speak'}</p></div>
        <button type="button" className="icon-btn !h-10 !w-10" aria-label={voiceOutput ? 'Mute assistant voice' : 'Enable assistant voice'} onClick={(event) => { event.stopPropagation(); setVoiceOutput((value) => !value) }}>{voiceOutput ? <Volume2 size={18}/> : <VolumeX size={18}/>}</button>
        <button type="button" className="icon-btn !h-11 !w-11" aria-label={isListening ? 'Turn voice assistant off' : 'Turn voice assistant on'} onClick={(event) => { event.stopPropagation(); if (!longPressRef.current) toggleListening() }}>{isListening ? <MicOff size={19}/> : <Mic size={19}/>}</button>
      </div>
      <p className="mt-1 text-right text-[0.58rem] text-muted">Long-press to move to the top bar</p>
    </div>
  )
}
