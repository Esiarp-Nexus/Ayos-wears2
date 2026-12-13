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

/** Keep Supabase Storage images on their original public URL.
 * The render/image endpoint requires image-transformation support and can return
 * errors on projects where that feature is unavailable. Native browser sizing
 * and object-fit handle presentation without breaking customer product photos.
 */
export function img(src: string, _opts: ImgOpts) {
  return src
}

export function srcSet(src: string, widths: number[], opts: Omit<ImgOpts, 'w'> = {}) {
  if (!widths.length || img(src, { ...opts, w: widths[0] }) === src) return undefined
  return widths.map((w) => `${img(src, { ...opts, w, h: opts.h ? Math.round((opts.h / widths[0]) * w) : undefined })} ${w}w`).join(', ')
}
