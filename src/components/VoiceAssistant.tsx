import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from '@tanstack/react-router'
import { Mic, MicOff, Volume2, X } from 'lucide-react'
import { useStore } from '@/lib/store'

type SpeechResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> }
type SpeechErrorEvent = { error: string }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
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

const clean = (value: string) => value.toLowerCase().replace(/[^a-z0-9\\s-]/g, ' ').replace(/\\s+/g, ' ').trim()
const singular = (value: string) => value.replace(/ies$/, 'y').replace(/s$/, '')

export function VoiceAssistant() {
  const { customer, products, categories, addToCart, notify } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const recognitionRef = useRef<Recognition | null>(null)
  const [listening, setListening] = useState(false)
  const [supported, setSupported] = useState(true)
  const [message, setMessage] = useState('Tap the microphone and tell me what you need.')
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => () => recognitionRef.current?.stop(), [])

  function speak(text: string) {
    setMessage(text)
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'en-NG'
      window.speechSynthesis.speak(utterance)
    }
  }

  function goToCatalogue(term?: string, categorySlug?: string) {
    void navigate({
      to: '/shop/catalogue',
      search: { q: term || undefined, cat: categorySlug || undefined },
    })
  }

  function handleCommand(transcript: string) {
    const command = clean(transcript)
    if (!command) return

    if (/^(stop listening|stop|cancel)$/.test(command)) {
      recognitionRef.current?.stop()
      speak('Okay. I have stopped listening.')
      return
    }
    if (/\b(cart|shopping bag)\b/.test(command) && /\b(go|open|show|view|take me|my)\b/.test(command)) {
      void navigate({ to: '/shop/cart' })
      speak('Opening your shopping cart.')
      return
    }
    if (/\b(checkout|pay|payment)\b/.test(command)) {
      void navigate({ to: '/shop/checkout' })
      speak('Taking you to checkout. Please review your order before payment.')
      return
    }
    if (/\b(order|orders)\b/.test(command)) {
      void navigate({ to: '/shop/orders' })
      speak('Opening your orders.')
      return
    }
    if (/\b(wishlist|saved items)\b/.test(command)) {
      void navigate({ to: '/shop/wishlist' })
      speak('Opening your wishlist.')
      return
    }
    if (/\b(home|homepage)\b/.test(command)) {
      void navigate({ to: '/shop' })
      speak('Taking you home.')
      return
    }

    const addMatch = command.match(/^(?:please )?add (.+?) to (?:my )?cart$/)
    if (addMatch) {
      const requested = addMatch[1].replace(/^(this|it)$/, '')
      let product = requested
        ? products.find((item) => clean(item.name) === requested)
          || products.find((item) => clean(item.name).includes(requested) || requested.includes(clean(item.name)))
        : undefined
      if (!product && (!requested || requested === 'this' || requested === 'it')) {
        const slug = location.pathname.match(/^\/shop\/product\/([^/]+)/)?.[1]
        product = products.find((item) => item.slug === slug)
      }
      if (!product) {
        speak('I could not identify that product. Please say its full name or open its product page first.')
        return
      }
      if (!product.available) {
        speak(product.name + ' is currently unavailable.')
        return
      }
      if (!customer) {
        speak('Please sign in before adding items to your cart.')
        void navigate({ to: '/login' })
        return
      }
      addToCart(product.id, {
        ...(product.sizes[0] ? { size: product.sizes[0] } : {}),
        ...(product.styles[0] ? { style: product.styles[0] } : {}),
        quantity: 1,
      })
      speak(product.name + ' has been added to your cart.')
      return
    }

    const searchMatch = command.match(/^(?:search for|find|look for) (.+)$/)
    if (searchMatch) {
      goToCatalogue(searchMatch[1])
      speak('Searching the catalogue for ' + searchMatch[1] + '.')
      return
    }

    const showMatch = command.match(/^(?:show me|show|open|take me to|go to) (?:the )?(.+)$/)
    const requested = showMatch?.[1]
    if (requested) {
      const category = categories.find((item) => {
        const name = clean(item.name)
        const slug = clean(item.slug.replace(/-/g, ' '))
        return name === requested || singular(name) === singular(requested) || slug === requested
          || name.includes(requested) || requested.includes(name)
      })
      if (category) {
        goToCatalogue(undefined, category.slug)
        speak('Showing ' + category.name + '.')
        return
      }
      const term = requested.replace(/^(men|mens|women|womens) /, '')
      const matchingProducts = products.filter((item) => clean(item.name + ' ' + item.description).includes(term))
      if (matchingProducts.length || term) {
        goToCatalogue(term)
        speak('Showing catalogue results for ' + term + '.')
        return
      }
    }

    speak('Sorry, I did not catch that. Try saying show me agbadas, go to my cart, or show my orders.')
  }

  function startListening() {
    const speechWindow = window as SpeechWindow
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setSupported(false)
      speak('Voice commands are not supported by this browser. Please try the latest Chrome browser.')
      return
    }
    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-NG'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1]?.[0]?.transcript || ''
        handleCommand(transcript)
      }
      recognition.onerror = (event) => {
        setListening(false)
        speak(event.error === 'not-allowed'
          ? 'Microphone access is blocked. Please allow microphone permission in your browser.'
          : 'I could not hear that clearly. Please tap the microphone and try again.')
      }
      recognition.onend = () => setListening(false)
      recognitionRef.current = recognition
    }
    try {
      recognitionRef.current.start()
      setListening(true)
      setMessage('I am listening. Speak now.')
    } catch {
      setListening(false)
      setMessage('Please wait a moment, then tap the microphone again.')
    }
  }

  if (!customer) return null

  return (
    <div className="fixed bottom-28 right-4 z-[70] flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {showHelp && (
        <div className="glass glass-strong animate-pop w-72 rounded-2xl p-4 shadow-xl">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold">Try saying</p>
            <button type="button" className="icon-btn !h-8 !w-8" aria-label="Close voice help" onClick={() => setShowHelp(false)}><X size={15} /></button>
          </div>
          <ul className="space-y-2 text-sm text-muted">
            <li>“Show me agbadas”</li>
            <li>“Show me shirts”</li>
            <li>“Search for senator wears”</li>
            <li>“Add this to my cart”</li>
            <li>“Go to my cart”</li>
            <li>“Show my orders”</li>
            <li>“Go to checkout”</li>
          </ul>
          <p className="mt-3 text-xs text-muted">Keep AYO’S WEARS open while speaking. Voice commands do not run while your phone is locked.</p>
        </div>
      )}
      <div className="glass glass-strong flex max-w-full items-center gap-2 rounded-full p-2 pl-4 shadow-xl">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold">{listening ? 'Listening…' : 'AYO Voice Assistant'}</p>
          <p className="max-w-44 truncate text-[0.68rem] text-muted">{supported ? message : 'Use Chrome for voice commands'}</p>
        </div>
        <button type="button" className="icon-btn !h-10 !w-10" aria-label="Voice command examples" onClick={() => setShowHelp((value) => !value)}>
          <Volume2 size={17} />
        </button>
        <button type="button" className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${listening ? 'bg-rose-500 text-white' : 'btn-primary'}`} aria-label={listening ? 'Stop voice commands' : 'Start voice commands'} onClick={() => listening ? recognitionRef.current?.stop() : startListening()}>
          {listening ? <MicOff size={19} /> : <Mic size={19} />}
        </button>
      </div>
    </div>
  )
}
