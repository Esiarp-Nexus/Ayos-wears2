import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

type Member = { id: string; full_name: string; position: string; biography: string; image_url: string }
export const Route = createFileRoute('/shop/team')({
  head: () => seo({ title: 'Our Team', description: 'Meet the craftspeople and creative team behind AYO’S WEARS.', path: '/shop/team' }),
  component: TeamPage,
})
function TeamPage() {
  const [members,setMembers] = useState<Member[]>([])
  const [loading,setLoading] = useState(isSupabaseConfigured)
  const [error,setError] = useState('')
  useEffect(() => {
    const supabase=getSupabaseClient()
    if(!supabase){setLoading(false);return}
    void supabase.from('team_members').select('id,full_name,position,biography,image_url').eq('published',true).order('sort_order').order('created_at').then(({data,error})=>{
      if(error)setError('Our team profiles could not be loaded.')
      else setMembers(data||[])
      setLoading(false)
    })
  },[])
  return <section className="pb-12">
    <header className="mx-auto mb-9 max-w-2xl text-center"><p className="eyebrow">The people behind the craft</p><h1 className="display mt-3 text-5xl sm:text-6xl">Meet Our Team</h1><p className="mt-3 text-sm leading-7 text-muted">A house is built by its people. Meet the hands, skill and dedication behind every AYO'S WEARS creation.</p></header>
    {loading ? <div className="glass p-10 text-center text-sm text-muted">Introducing our team…</div> : error ? <div role="alert" className="glass p-8 text-center text-sm text-rose-400">{error}</div> : members.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{members.map(member=><article key={member.id} className="glass overflow-hidden rounded-[1.6rem]"><div className="aspect-[4/5] bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">{member.image_url ? <Photo src={member.image_url} alt={member.full_name} widths={[480,720]} sizes="(min-width:1024px) 30vw, (min-width:640px) 45vw, 100vw" ratio={4/5} position="top"/> : <div className="grid h-full place-items-center text-accent"><Users size={42}/></div>}</div><div className="p-5"><p className="eyebrow">{member.position}</p><h2 className="display mt-2 text-3xl">{member.full_name}</h2>{member.biography && <p className="mt-3 whitespace-pre-line text-sm leading-7 text-muted">{member.biography}</p>}</div></article>)}</div> : <div className="glass px-6 py-16 text-center"><Users size={32} className="mx-auto text-accent"/><h2 className="display mt-4 text-3xl">A team built on craft</h2><p className="mx-auto mt-2 max-w-md text-sm leading-7 text-muted">Our team profiles will appear here as they are introduced. Every garment carries the care of the people who make it.</p></div>}
  </section>
}
