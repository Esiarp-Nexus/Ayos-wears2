import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Crown } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

type Founder = { full_name: string; title: string; biography: string; vision: string; image_url: string }
const empty: Founder = { full_name: '', title: 'Founder & Creative Director', biography: '', vision: '', image_url: '' }

export const Route = createFileRoute('/shop/founder')({
  head: () => seo({ title: 'Meet the Founder', description: "Discover the person and philosophy behind AYO'S WEARS, a luxury African menswear house.", path: '/shop/founder' }),
  component: FounderPage,
})

function FounderPage() {
  const [founder, setFounder] = useState<Founder>(empty)
  const [loading, setLoading] = useState(isSupabaseConfigured && !isPreviewMode)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!isSupabaseConfigured) { setLoading(false); return }
    const supabase = getSupabaseClient()
    if (!supabase) { setLoading(false); setError('Founder profile is temporarily unavailable.'); return }
    void supabase.from('brand_founder').select('full_name,title,biography,vision,image_url').eq('id',1).maybeSingle().then(({data,error}) => {
      if (error) setError('Founder profile could not be loaded.')
      else if (data) setFounder(data)
      setLoading(false)
    })
  }, [])
  return <article className="mx-auto max-w-5xl pb-12">
    <header className="mb-8 text-center"><p className="eyebrow">The house behind the craft</p><h1 className="display mt-3 text-5xl sm:text-6xl">Meet the Founder</h1><p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted">Every great house begins with a vision. Discover the person and purpose behind AYO'S WEARS.</p></header>
    {loading ? <div className="glass p-10 text-center text-sm text-muted">Loading the founder's story…</div> : error ? <div role="alert" className="glass p-8 text-center text-sm text-rose-400">{error}</div> : <div className="grid items-center gap-8 md:grid-cols-[0.9fr_1.1fr]">
      <div className="glass overflow-hidden rounded-[2rem] p-2">{founder.image_url ? <Photo src={founder.image_url} alt={founder.full_name || "Founder of AYO'S WEARS"} widths={[640,960]} sizes="(min-width:768px) 40vw,100vw" ratio={4/5} position="top"/> : <div className="grid aspect-[4/5] place-items-center bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] text-accent"><Crown size={52}/></div>}</div>
      <div className="space-y-5"><p className="eyebrow">{founder.title}</p><h2 className="display text-4xl sm:text-5xl">{founder.full_name || "The vision behind the house"}</h2>{founder.biography ? <p className="whitespace-pre-line text-sm leading-8 text-muted">{founder.biography}</p> : <p className="text-sm leading-8 text-muted">The founder's story will be shared here soon. We believe in African craftsmanship, considered design and clothing made with purpose.</p>}{founder.vision && <blockquote className="border-l-2 border-accent pl-5 font-serif text-2xl italic leading-relaxed">{founder.vision}</blockquote>}</div>
    </div>}
  </article>
}
