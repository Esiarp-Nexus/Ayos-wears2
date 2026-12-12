const naira = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  maximumFractionDigits: 0,
})

export function formatNaira(amount: number) {
  return naira.format(amount)
}

export function formatDate(iso: string, withTime = false) {
  return new Date(iso).toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
  })
}

type ImgOpts = { w: number; h?: number; fit?: 'cover' | 'contain'; position?: 'top' | 'bottom' | 'center'; q?: number }

/** Use Supabase Storage transformations when available; other images stay at their original URL. */
export function img(src: string, { w, q = 78 }: ImgOpts) {
  try {
    const url = new URL(src)
    if (!url.pathname.includes('/storage/v1/object/public/')) return src

    url.pathname = url.pathname.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/')
    url.searchParams.set('width', String(w))
    url.searchParams.set('quality', String(q))
    url.searchParams.set('format', 'webp')
    return url.toString()
  } catch {
    return src
  }
}

export function srcSet(src: string, widths: number[], opts: Omit<ImgOpts, 'w'> = {}) {
  if (!widths.length || img(src, { ...opts, w: widths[0] }) === src) return undefined
  return widths.map((w) => `${img(src, { ...opts, w, h: opts.h ? Math.round((opts.h / widths[0]) * w) : undefined })} ${w}w`).join(', ')
}
