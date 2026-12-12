import { img, srcSet } from '@/lib/format'

/** Responsive, CDN-optimised photograph. `ratio` is width/height of the rendered crop. */
export function Photo({
  src,
  alt,
  widths = [320, 480, 720],
  sizes = '(min-width: 1024px) 25vw, 50vw',
  ratio = 3 / 4,
  position,
  className = '',
  priority = false,
}: {
  src: string
  alt: string
  widths?: number[]
  sizes?: string
  ratio?: number
  position?: 'top' | 'bottom' | 'center'
  className?: string
  priority?: boolean
}) {
  const set = srcSet(src, widths, { h: Math.round(widths[0] / ratio), fit: 'cover', position })
  const base = widths[widths.length - 1]
  return (
    <img
      src={img(src, { w: base, h: Math.round(base / ratio), fit: 'cover', position })}
      srcSet={set}
      sizes={sizes}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      style={{ objectPosition: position === 'top' ? 'center top' : position === 'bottom' ? 'center bottom' : 'center' }}
      className={`h-full w-full object-cover ${className}`}
    />
  )
}
