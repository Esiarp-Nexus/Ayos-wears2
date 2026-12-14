import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ImagePlus, Loader2, Plus, Save, Trash2, Users } from 'lucide-react'
import { Field } from '@/components/AuthShell'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

type Founder = { full_name: string; title: string; biography: string; vision: string; image_url: string }
type Member = { id: string; full_name: string; position: string; biography: string; image_url: string; sort_order: number; published: boolean }
const emptyFounder: Founder = { full_name: '', title: 'Founder & Creative Director', biography: '', vision: '', image_url: '' }
const emptyMember = { full_name: '', position: '', biography: '', image_url: '', sort_order: 0, published: true }

export const Route = createFileRoute('/admin/brand')({
  head: () => seo({ title: 'Brand & Team Management', description: 'Manage the AYO’S WEARS founder story and team profiles.', path: '/admin/brand', noindex: true }),
  component: BrandManagement,
})

function BrandManagement() {
  const [founder,setFounder]=useState<Founder>(emptyFounder)
  const [members,setMembers]=useState<Member[]>([])
  const [draft,setDraft]=useState({...emptyMember})
  const [editing,setEditing]=useState<string|null>(null)
  const [busy,setBusy]=useState(false)
  const [loading,setLoading]=useState(true)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const supabase=getSupabaseClient()

  async function load(){
    if(!supabase){setError('Supabase is unavailable.');setLoading(false);return}
    const [f,t]=await Promise.all([
      supabase.from('brand_founder').select('full_name,title,biography,vision,image_url').eq('id',1).maybeSingle(),
      supabase.from('team_members').select('id,full_name,position,biography,image_url,sort_order,published').order('sort_order').order('created_at')
    ])
    if(f.error||t.error){setError('Brand profiles could not be loaded.');setLoading(false);return}
    setFounder(f.data||emptyFounder);setMembers(t.data||[]);setLoading(false)
  }
  useEffect(()=>{void load()},[])

  async function upload(file:File,folder:'founder'|'team'){
    if(!supabase) throw new Error('Supabase is unavailable.')
    if(!file.type.startsWith('image/')) throw new Error('Choose an image file.')
    if(file.size>8*1024*1024) throw new Error('Images must be 8 MB or smaller.')
    const ext=file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg'
    const path=`brand/${folder}/${crypto.randomUUID()}.${ext}`
    const {error}=await supabase.storage.from('product-images').upload(path,file,{cacheControl:'3600',upsert:false})
    if(error) throw error
    return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
  }

  async function saveFounder(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase)return
    const form=new FormData(event.currentTarget)
    setBusy(true);setError('');setMessage('')
    try{
      let image_url=founder.image_url
      const file=form.get('photo')
      if(file instanceof File&&file.size) image_url=await upload(file,'founder')
      const next={full_name:String(form.get('full_name')||'').trim(),title:String(form.get('title')||'').trim(),biography:String(form.get('biography')||'').trim(),vision:String(form.get('vision')||'').trim(),image_url}
      const {error}=await supabase.from('brand_founder').upsert({id:1,...next,updated_at:new Date().toISOString()})
      if(error)throw error
      setFounder(next);setMessage('Founder profile saved.')
    }catch(cause){setError(cause instanceof Error?cause.message:'Founder profile could not be saved.')}
    finally{setBusy(false)}
  }

  async function saveMember(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase)return
    const form=new FormData(event.currentTarget)
    setBusy(true);setError('');setMessage('')
    try{
      let image_url=draft.image_url
      const file=form.get('photo')
      if(file instanceof File&&file.size) image_url=await upload(file,'team')
      const values={full_name:String(form.get('full_name')||'').trim(),position:String(form.get('position')||'').trim(),biography:String(form.get('biography')||'').trim(),image_url,sort_order:Number(form.get('sort_order')||0),published:form.get('published')==='on',updated_at:new Date().toISOString()}
      if(!values.full_name)throw new Error('Enter the team member name.')
      const result=editing
        ? await supabase.from('team_members').update(values).eq('id',editing)
        : await supabase.from('team_members').insert(values)
      if(result.error)throw result.error
      setDraft({...emptyMember});setEditing(null);setMessage(editing?'Team member updated.':'Team member added.')
      await load()
    }catch(cause){setError(cause instanceof Error?cause.message:'Team member could not be saved.')}
    finally{setBusy(false)}
  }

  async function removeMember(id:string){
    if(!supabase||!window.confirm('Remove this team profile from AYO’S WEARS?'))return
    setBusy(true);setError('');setMessage('')
    const {error}=await supabase.from('team_members').delete().eq('id',id)
    if(error)setError(error.message)
    else{setMessage('Team profile removed.');await load()}
    setBusy(false)
  }

  function editMember(member:Member){
    setEditing(member.id);setDraft({full_name:member.full_name,position:member.position,biography:member.biography,image_url:member.image_url,sort_order:member.sort_order,published:member.published})
    window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'})
  }

  if(!isSupabaseConfigured)return <div className="glass p-8">Configure Supabase to manage brand profiles.</div>
  return <div className="space-y-8 pb-12">
    <header><p className="eyebrow">The house identity</p><h1 className="display mt-2 text-5xl">Brand & Team</h1><p className="mt-2 text-sm text-muted">Manage the founder story and the people customers see on the public website.</p></header>
    {error&&<p role="alert" className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
    {message&&<p role="status" className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-500">{message}</p>}
    {loading?<div className="glass p-10 text-center text-sm text-muted">Loading brand profiles…</div>:<>
      <section className="glass p-5 sm:p-7"><div className="mb-5"><p className="eyebrow">Leadership</p><h2 className="display mt-1 text-3xl">Founder profile</h2></div>
        <form onSubmit={saveFounder} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" id="founder-name" name="full_name" defaultValue={founder.full_name}/><Field label="Title" id="founder-title" name="title" defaultValue={founder.title}/></div>
          <label className="block"><span className="label">Founder biography</span><textarea name="biography" defaultValue={founder.biography} rows={5} className="field min-h-32 resize-y"/></label>
          <label className="block"><span className="label">Founder vision / signature message</span><textarea name="vision" defaultValue={founder.vision} rows={3} className="field min-h-24 resize-y"/></label>
          <label className="block"><span className="label">Portrait photograph</span><input name="photo" type="file" accept="image/*" className="field !h-auto py-3"/><span className="mt-1 block text-xs text-muted">JPG, PNG or WebP · Maximum 8 MB</span></label>
          {founder.image_url&&<img src={founder.image_url} alt="Current founder portrait" className="h-36 w-28 rounded-xl object-cover"/>}
          <button className="btn btn-primary" disabled={busy}>{busy?<Loader2 size={17} className="animate-spin"/>:<Save size={17}/>} Save founder profile</button>
        </form>
      </section>
      <section className="space-y-4"><div><p className="eyebrow">The people behind the craft</p><h2 className="display mt-1 text-3xl">Team members</h2></div>
        {members.length?members.map(member=><article key={member.id} className="glass flex flex-wrap items-center gap-4 p-4">{member.image_url?<img src={member.image_url} alt="" className="h-20 w-16 rounded-xl object-cover"/>:<span className="icon-btn"><Users/></span>}<div className="min-w-0 flex-1"><p className="font-semibold">{member.full_name}</p><p className="text-xs text-muted">{member.position} · {member.published?'Published':'Hidden'}</p></div><button type="button" className="btn btn-glass !min-h-10" onClick={()=>editMember(member)}>Edit</button><button type="button" className="icon-btn text-rose-400" aria-label={`Remove ${member.full_name}`} disabled={busy} onClick={()=>void removeMember(member.id)}><Trash2 size={16}/></button></article>):<div className="glass p-6 text-sm text-muted">No team profiles have been added yet.</div>}
      </section>
      <section className="glass p-5 sm:p-7"><div className="mb-5"><p className="eyebrow">{editing?'Update profile':'Grow the team story'}</p><h2 className="display mt-1 text-3xl">{editing?'Edit team member':'Add a team member'}</h2></div>
        <form onSubmit={saveMember} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" id="member-name" name="full_name" value={draft.full_name} onChange={v=>setDraft(d=>({...d,full_name:v}))} required/><Field label="Position / specialty" id="member-position" name="position" value={draft.position} onChange={v=>setDraft(d=>({...d,position:v}))}/></div>
          <label className="block"><span className="label">Short biography</span><textarea name="biography" value={draft.biography} onChange={e=>setDraft(d=>({...d,biography:e.target.value}))} rows={4} className="field min-h-28 resize-y"/></label>
          <div className="grid gap-4 sm:grid-cols-2"><label className="block"><span className="label">Profile photograph</span><input name="photo" type="file" accept="image/*" className="field !h-auto py-3"/><span className="mt-1 block text-xs text-muted">Maximum 8 MB</span></label><Field label="Display order" id="member-order" name="sort_order" type="number" value={String(draft.sort_order)} onChange={v=>setDraft(d=>({...d,sort_order:Number(v)||0}))}/></div>
          {draft.image_url&&<img src={draft.image_url} alt="Current team member portrait" className="h-32 w-24 rounded-xl object-cover"/>}
          <label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" checked={draft.published} onChange={e=>setDraft(d=>({...d,published:e.target.checked}))} className="h-4 w-4 accent-[var(--accent)]"/> Publish this profile publicly</label>
          <div className="flex flex-wrap gap-2"><button className="btn btn-primary" disabled={busy}>{busy?<Loader2 size={17} className="animate-spin"/>:<Plus size={17}/>} {editing?'Save changes':'Add team member'}</button>{editing&&<button type="button" className="btn btn-glass" onClick={()=>{setEditing(null);setDraft({...emptyMember})}}>Cancel edit</button>}</div>
        </form>
      </section>
    </>}
  </div>
}
