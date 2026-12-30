/**
 * PREVIEW FIXTURES — used for local development without Supabase configuration.
 *
 * The shapes mirror the Supabase tables used by the live storefront. Production
 * data is loaded through the Supabase-backed store and order accessors.
 */

export type Collection = 'men' | 'women'

export interface Category {
  id: string
  slug: string
  name: string
  collection: Collection
  image: string
  blurb: string
}

export interface Product {
  id: string
  slug: string
  name: string
  categoryId: string
  price: number
  images: string[]
  description: string
  details: string[]
  sizes: string[]
  styles: string[]
  available: boolean
  featured: boolean
  newArrival: boolean
  popular: boolean
  createdAt: string
}

export type OrderStatus =
  | 'Awaiting Confirmation'
  | 'Confirmed'
  | 'Processing'
  | 'Dispatched'
  | 'Delivered'
  | 'Cancelled'
  | 'pending'
  | 'processing'
  | 'ready_for_delivery'
  | 'shipped'
  | 'delivered'
  | 'cancelled'

export const ORDER_FLOW: Array<{ key: OrderStatus; label: string }> = [
  { key: 'Awaiting Confirmation', label: 'Awaiting Confirmation' },
  { key: 'Confirmed', label: 'Confirmed' },
  { key: 'Processing', label: 'Processing' },
  { key: 'Dispatched', label: 'Dispatched' },
  { key: 'Delivered', label: 'Delivered' },
]

export const STATUS_LABEL: Record<OrderStatus, string> = {
  ...Object.fromEntries(ORDER_FLOW.map((s) => [s.key, s.label])),
  pending: 'Awaiting Confirmation',
  processing: 'Processing',
  ready_for_delivery: 'Processing',
  shipped: 'Dispatched',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
} as Record<OrderStatus, string>

export interface Order {
  reference: string
  createdAt: string
  customerName: string
  customerEmail: string
  customerPhone: string
  items: Array<{ productId: string; name: string; image: string; price: number; quantity: number; size?: string }>
  subtotal: number
  deliveryFee: number
  total: number
  paymentStatus: 'pending' | 'paid' | 'failed' | 'refunded'
  paymentReference?: string
  paymentMethod?: string
  status: OrderStatus
  delivery: { address: string; city: string; state: string; instructions?: string; tracking?: string }
}

export interface Notification {
  id: string
  title: string
  body: string
  createdAt: string
  read: boolean
  kind: 'payment' | 'order' | 'announcement'
  link?: string | null
}

export interface Announcement {
  id: string
  text: string
}

export const storeSettings = {
  storeName: "AYO'S WEARS",
  tagline: 'Bespoke Nigerian elegance, tailored to you.',
  /** Entered by the administrator in Settings — intentionally empty until then. */
  whatsappNumber: '+2349134320637',
  deliveryFee: 3500,
  contactEmail: '',
  contactPhone: '',
  banner: {
    eyebrow: 'The Owambe Edit · 2026',
    headline: 'Dressed for every celebration.',
    description:
      'Hand-finished agbada, senator and iro & buba sets in midnight navy and silver — cut to your measurements and delivered across Nigeria.',
    image: '/img/hero.png',
    cta: 'Shop the edit',
  },
}

export const announcements: Announcement[] = [
  { id: 'a1', text: 'Festive season orders close 15 December — submit measurements early for guaranteed delivery.' },
  { id: 'a2', text: 'Free alterations on every bespoke agbada for the first fitting.' },
]

export const categories: Category[] = [
  { id: 'c-senator', slug: 'senator', name: 'Senator Outfits', collection: 'men', image: '/img/senator-navy.png', blurb: 'Sharp, slim-tailored two-piece sets.' },
  { id: 'c-agbada', slug: 'agbada', name: 'Agbada', collection: 'men', image: '/img/agbada-white.png', blurb: 'Grand three-piece ceremonial robes.' },
  { id: 'c-native', slug: 'native-shirts', name: 'Native Shirts', collection: 'men', image: '/img/native-shirt.png', blurb: 'Everyday native with an embroidered edge.' },
  { id: 'c-trad-men', slug: 'traditional-men', name: 'Traditional Outfits', collection: 'men', image: '/img/traditional-men.png', blurb: 'Buba, sokoto and fila in aso-oke.' },
  { id: 'c-kaftan', slug: 'kaftans', name: 'Kaftans', collection: 'men', image: '/img/kaftan-silver.png', blurb: 'Minimal, modern, effortlessly regal.' },
  { id: 'c-trad-women', slug: 'traditional-women', name: "Women's Traditional", collection: 'women', image: '/img/women-iro.png', blurb: 'Iro & buba with sculpted gele.' },
  { id: 'c-agbada-women', slug: 'agbada-inspired', name: 'Agbada-Inspired Designs', collection: 'women', image: '/img/women-agbada.png', blurb: 'Flowing silhouettes, statement sleeves.' },
  { id: 'c-gowns', slug: 'gowns', name: 'Gowns & Ankara', collection: 'women', image: '/img/women-ankara.png', blurb: 'Structured gowns in bold prints.' },
]

const day = (n: number) => new Date(Date.UTC(2026, 11, 5) - n * 86400000).toISOString()

export const products: Product[] = [
  {
    id: 'p1', slug: 'midnight-senator-set', name: 'Midnight Senator Set', categoryId: 'c-senator', price: 55000,
    images: ['/img/senator-navy.png', '/img/kaftan-silver.png'],
    description: 'A slim-cut navy senator top and tapered trousers with tonal embroidery tracing the neckline. Our signature everyday luxury piece.',
    details: ['Premium cashmere-blend wool', 'Tonal hand embroidery at neckline', 'Tapered trousers with side pockets', 'Made to your measurements in 7–10 days'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL', 'Custom'], styles: ['Long sleeve', 'Short sleeve'],
    available: true, featured: true, newArrival: true, popular: true, createdAt: day(2),
  },
  {
    id: 'p2', slug: 'ivory-grand-agbada', name: 'Ivory Grand Agbada', categoryId: 'c-agbada', price: 185000,
    images: ['/img/agbada-white.png', '/img/traditional-men.png'],
    description: 'A ceremonial three-piece agbada in ivory with a navy embroidered chest panel — built for weddings, chieftaincy and milestone celebrations.',
    details: ['Three-piece: agbada, buba and sokoto', 'Navy machine-and-hand embroidery', 'Matching fila included', 'Made to your measurements in 10–14 days'],
    sizes: ['M', 'L', 'XL', 'XXL', 'Custom'], styles: ['With fila', 'Without fila'],
    available: true, featured: true, newArrival: false, popular: true, createdAt: day(20),
  },
  {
    id: 'p3', slug: 'royal-native-shirt', name: 'Royal Geometric Native Shirt', categoryId: 'c-native', price: 38000,
    images: ['/img/native-shirt.png', '/img/senator-navy.png'],
    description: 'Short-sleeve royal blue native shirt with a geometric embroidered placket. Smart enough for Friday service, relaxed enough for Saturday.',
    details: ['Breathable cotton-linen blend', 'Geometric placket embroidery', 'Pairs with tailored trousers', 'Ready in 5–7 days'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], styles: ['Short sleeve', 'Long sleeve'],
    available: true, featured: false, newArrival: true, popular: true, createdAt: day(4),
  },
  {
    id: 'p4', slug: 'aso-oke-buba-sokoto', name: 'Aso-Oke Buba & Sokoto', categoryId: 'c-trad-men', price: 95000,
    images: ['/img/traditional-men.png', '/img/agbada-white.png'],
    description: 'Midnight blue hand-woven aso-oke buba and sokoto with a matching fila — tradition, worn with quiet authority.',
    details: ['Hand-woven aso-oke', 'Fila cap included', 'Fully lined buba', 'Made to your measurements in 10 days'],
    sizes: ['M', 'L', 'XL', 'XXL', 'Custom'], styles: [],
    available: true, featured: true, newArrival: false, popular: false, createdAt: day(14),
  },
  {
    id: 'p5', slug: 'silver-line-kaftan', name: 'Silver Line Kaftan', categoryId: 'c-kaftan', price: 48000,
    images: ['/img/kaftan-silver.png', '/img/native-shirt.png'],
    description: 'A minimalist silver-grey kaftan with crisp navy piping and a matching cap. Modern tailoring, zero fuss.',
    details: ['Lightweight Italian suiting', 'Contrast navy piping', 'Matching cap included', 'Ready in 7 days'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], styles: ['With cap', 'Without cap'],
    available: false, featured: false, newArrival: true, popular: false, createdAt: day(1),
  },
  {
    id: 'p6', slug: 'navy-lace-iro-buba', name: 'Navy Lace Iro & Buba', categoryId: 'c-trad-women', price: 120000,
    images: ['/img/women-iro.png', '/img/women-ankara.png'],
    description: 'Navy and silver lace iro and buba with a sculpted matching gele — the ensemble for every owambe on your calendar.',
    details: ['Premium cord lace', 'Iro, buba, gele and ipele', 'Hand-beaded neckline', 'Made to your measurements in 10 days'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom'], styles: ['With gele', 'Without gele'],
    available: true, featured: true, newArrival: true, popular: true, createdAt: day(3),
  },
  {
    id: 'p7', slug: 'ice-silk-agbada-gown', name: 'Ice Silk Agbada Gown', categoryId: 'c-agbada-women', price: 98000,
    images: ['/img/women-agbada.png', '/img/women-iro.png'],
    description: 'An agbada-inspired flowing kaftan gown in icy blue silk with a silver embroidered neckline and dramatic wide sleeves.',
    details: ['Silk satin with natural drape', 'Silver hand embroidery', 'Matching trousers included', 'Ready in 7–10 days'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'], styles: [],
    available: true, featured: true, newArrival: true, popular: false, createdAt: day(0),
  },
  {
    id: 'p8', slug: 'azure-ankara-mermaid-gown', name: 'Azure Ankara Mermaid Gown', categoryId: 'c-gowns', price: 72000,
    images: ['/img/women-ankara.png', '/img/women-agbada.png'],
    description: 'A fitted mermaid gown in navy and sky ankara, finished with structured puff shoulders that hold their shape all evening.',
    details: ['100% cotton wax print', 'Structured puff shoulders', 'Concealed back zip', 'Made to your measurements in 7 days'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'Custom'], styles: ['Long', 'Midi'],
    available: true, featured: false, newArrival: false, popular: true, createdAt: day(9),
  },
]

export const sampleOrders: Order[] = [
  {
    reference: 'AYW-26-7KQ4M2', createdAt: day(6), customerName: 'Adaeze Okafor', customerEmail: 'adaeze@example.com', customerPhone: '+234 803 000 0000',
    items: [
      { productId: 'p6', name: 'Navy Lace Iro & Buba', image: '/img/women-iro.png', price: 120000, quantity: 1, size: 'M' },
      { productId: 'p3', name: 'Royal Geometric Native Shirt', image: '/img/native-shirt.png', price: 38000, quantity: 2, size: 'L' },
    ],
    subtotal: 196000, deliveryFee: 3500, total: 199500, paymentStatus: 'paid', paymentReference: 'PSK_T8f2a91c', paymentMethod: 'Card',
    status: 'Processing', delivery: { address: '14 Admiralty Way', city: 'Lekki', state: 'Lagos', instructions: 'Call on arrival' },
  },
  {
    reference: 'AYW-26-3HD8P1', createdAt: day(24), customerName: 'Adaeze Okafor', customerEmail: 'adaeze@example.com', customerPhone: '+234 803 000 0000',
    items: [{ productId: 'p2', name: 'Ivory Grand Agbada', image: '/img/agbada-white.png', price: 185000, quantity: 1, size: 'XL' }],
    subtotal: 185000, deliveryFee: 3500, total: 188500, paymentStatus: 'paid', paymentReference: 'PSK_T1c77d03', paymentMethod: 'Bank transfer',
    status: 'Delivered', delivery: { address: '14 Admiralty Way', city: 'Lekki', state: 'Lagos', tracking: 'GIG-55120934' },
  },
]

export const sampleNotifications: Notification[] = [
  { id: 'n1', kind: 'order', title: 'Your order is being tailored', body: 'AYW-26-7KQ4M2 has moved to Processing.', createdAt: day(2), read: false },
  { id: 'n2', kind: 'payment', title: 'Payment confirmed', body: 'We received ₦199,500 for AYW-26-7KQ4M2.', createdAt: day(6), read: false },
  { id: 'n3', kind: 'announcement', title: 'The Owambe Edit is here', body: 'Eight new pieces in midnight navy and silver.', createdAt: day(7), read: true },
  { id: 'n4', kind: 'order', title: 'Delivered', body: 'AYW-26-3HD8P1 was delivered. Enjoy your agbada!', createdAt: day(18), read: true },
]

/* ---------------- Administrator preview data ---------------- */

export const adminCustomers = [
  { id: 'u1', name: 'Adaeze Okafor', email: 'adaeze@example.com', phone: '+234 803 000 0000', city: 'Lekki, Lagos', orders: 2, joined: day(30) },
  { id: 'u2', name: 'Tunde Bakare', email: 'tunde@example.com', phone: '+234 806 000 0000', city: 'Ibadan, Oyo', orders: 1, joined: day(3) },
  { id: 'u3', name: 'Chiamaka Eze', email: 'chiamaka@example.com', phone: '+234 809 000 0000', city: 'Enugu, Enugu', orders: 3, joined: day(1) },
  { id: 'u4', name: 'Ibrahim Musa', email: 'ibrahim@example.com', phone: '+234 802 000 0000', city: 'Abuja, FCT', orders: 0, joined: day(0) },
]

export const adminOrders: Order[] = [
  ...sampleOrders,
  {
    reference: 'AYW-26-9TR2X5', createdAt: day(0), customerName: 'Chiamaka Eze', customerEmail: 'chiamaka@example.com', customerPhone: '+234 809 000 0000',
    items: [{ productId: 'p7', name: 'Ice Silk Agbada Gown', image: '/img/women-agbada.png', price: 98000, quantity: 1, size: 'S' }],
    subtotal: 98000, deliveryFee: 3500, total: 101500, paymentStatus: 'paid', paymentReference: 'PSK_T44b0e1a', paymentMethod: 'Card',
    status: 'Confirmed', delivery: { address: '3 Ogui Road', city: 'Enugu', state: 'Enugu' },
  },
  {
    reference: 'AYW-26-2LM6V8', createdAt: day(1), customerName: 'Tunde Bakare', customerEmail: 'tunde@example.com', customerPhone: '+234 806 000 0000',
    items: [
      { productId: 'p1', name: 'Midnight Senator Set', image: '/img/senator-navy.png', price: 55000, quantity: 2, size: 'XL' },
      { productId: 'p4', name: 'Aso-Oke Buba & Sokoto', image: '/img/traditional-men.png', price: 95000, quantity: 1, size: 'XL' },
    ],
    subtotal: 205000, deliveryFee: 3500, total: 208500, paymentStatus: 'pending',
    status: 'Awaiting Confirmation', delivery: { address: '22 Ring Road', city: 'Ibadan', state: 'Oyo' },
  },
  {
    reference: 'AYW-26-5BN1C3', createdAt: day(3), customerName: 'Chiamaka Eze', customerEmail: 'chiamaka@example.com', customerPhone: '+234 809 000 0000',
    items: [{ productId: 'p8', name: 'Azure Ankara Mermaid Gown', image: '/img/women-ankara.png', price: 72000, quantity: 1, size: 'M' }],
    subtotal: 72000, deliveryFee: 3500, total: 75500, paymentStatus: 'paid', paymentReference: 'PSK_T90aa2f7', paymentMethod: 'USSD',
    status: 'Dispatched', delivery: { address: '3 Ogui Road', city: 'Enugu', state: 'Enugu', tracking: 'GIG-55128871' },
  },
]

/** Daily paid sales for the last 7 days (₦), oldest first. */
export const salesLast7Days = [
  { label: 'Sat', value: 75500 },
  { label: 'Sun', value: 0 },
  { label: 'Mon', value: 199500 },
  { label: 'Tue', value: 38000 },
  { label: 'Wed', value: 112000 },
  { label: 'Thu', value: 0 },
  { label: 'Fri', value: 101500 },
]

/* ---------------- Accessors (swap these for Supabase queries) ---------------- */

export const getCategory = (id: string) => categories.find((c) => c.id === id)
export const getProduct = (id: string) => products.find((p) => p.id === id)
export const getProductBySlug = (slug: string) => products.find((p) => p.slug === slug)
