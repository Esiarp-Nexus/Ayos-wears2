import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Loader2, Plus, Save, Trash2, Users } from 'lucide-react'
import { Field } from '@/components/AuthShell'
import { getSupabaseClient, isSupabaseConfigured } from '@/lib/supabase'
import { seo } from '@/lib/seo'

type Founder = { full_name: string; title: string; biography: string; vision: string; image_url: string; imageFile?: File }
type Member = { id: string; full_name: string; position: string; biography: string; image_url: string; sort_order: number; published: boolean; imageFile?: File }
const emptyFounder: Founder = { full_name: '', title: 'Founder & Creative Director', biography: '', vision: '', image_url: '' }
const emptyMember: Omit<Member, 'id'> = { full_name: '', position: '', biography: '', image_url: '', sort_order: 0, published: true }

const BRAND_FILES_DB = 'ayos-wears-admin-files'
const BRAND_FILES_STORE = 'drafts'
const FOUNDER_FILE_KEY = 'selected-founder-file'
const TEAM_FILE_KEY = 'selected-team-file'
const TEAM_EDITING_KEY = 'ayos-brand-team-editing-v1'

function getBrandImageMime(file:File){
  if(['image/jpeg','image/png','image/webp'].includes(file.type))return file.type
  const ext=file.name.split('.').pop()?.toLowerCase()
  return ext==='jpg'||ext==='jpeg'?'image/jpeg':ext==='png'?'image/png':ext==='webp'?'image/webp':''
}

function openBrandFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(BRAND_FILES_DB, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(BRAND_FILES_STORE)) request.result.createObjectStore(BRAND_FILES_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open local image storage.'))
  })
}
async function saveBrandFile(key: string, file: File) {
  const db = await openBrandFilesDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BRAND_FILES_STORE, 'readwrite')
    tx.objectStore(BRAND_FILES_STORE).put(file, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Could not preserve selected photograph.'))
    tx.onabort = () => reject(tx.error || new Error('Saving selected photograph was interrupted.'))
  })
  db.close()
}
async function loadBrandFile(key: string): Promise<File | null> {
  const db = await openBrandFilesDb()
  const file = await new Promise<File | null>((resolve, reject) => {
    const request = db.transaction(BRAND_FILES_STORE, 'readonly').objectStore(BRAND_FILES_STORE).get(key)
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result as File : null)
    request.onerror = () => reject(request.error || new Error('Could not restore selected photograph.'))
  })
  db.close()
  return file
}
async function clearBrandFile(key: string) {
  const db = await openBrandFilesDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BRAND_FILES_STORE, 'readwrite')
    tx.objectStore(BRAND_FILES_STORE).delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Could not clear saved photograph.'))
  })
  db.close()
}

export const Route = createFileRoute('/admin/brand')({
  head: () => seo({ title: 'Brand & Team Management', description: 'Manage the AYO’S WEARS founder story and team profiles.', path: '/admin/brand', noindex: true }),
  component: BrandManagement,
})

function BrandManagement() {
  const [founder,setFounder]=useState<Founder>(()=>{if(typeof window==='undefined')return emptyFounder;try{return JSON.parse(sessionStorage.getItem('ayos-brand-founder-draft-v1')||'null')||emptyFounder}catch{return emptyFounder}})
  const [members,setMembers]=useState<Member[]>([])
  const [draft,setDraft]=useState(()=>{if(typeof window==='undefined')return {...emptyMember};try{return JSON.parse(sessionStorage.getItem('ayos-brand-team-draft-v1')||'null')||{...emptyMember}}catch{return {...emptyMember}}})
  const [editing,setEditing]=useState<string|null>(()=>{if(typeof window==='undefined')return null;try{return sessionStorage.getItem(TEAM_EDITING_KEY)}catch{return null}})
  const [busy,setBusy]=useState(false)
  const [loading,setLoading]=useState(true)
  const [message,setMessage]=useState('')
  const [error,setError]=useState('')
  const [founderPreview,setFounderPreview]=useState('')
  const [memberPreview,setMemberPreview]=useState('')
  const [founderPhotoStatus,setFounderPhotoStatus]=useState('')
  const [memberPhotoStatus,setMemberPhotoStatus]=useState('')
  const founderPreviewUrlRef=useRef<string|null>(null)
  const memberPreviewUrlRef=useRef<string|null>(null)
  function setPhotoPreview(kind:'founder'|'team',file:File){
    const ref=kind==='founder'?founderPreviewUrlRef:memberPreviewUrlRef
    const setter=kind==='founder'?setFounderPreview:setMemberPreview
    if(ref.current)URL.revokeObjectURL(ref.current)
    const url=URL.createObjectURL(file)
    ref.current=url
    setter(url)
  }
  function clearPhotoPreview(kind:'founder'|'team'){
    const ref=kind==='founder'?founderPreviewUrlRef:memberPreviewUrlRef
    const setter=kind==='founder'?setFounderPreview:setMemberPreview
    if(ref.current)URL.revokeObjectURL(ref.current)
    ref.current=null
    setter('')
  }
  const supabase=getSupabaseClient()

  async function load(){
    if(!supabase){setError('Supabase is unavailable.');setLoading(false);return}
    const [f,t]=await Promise.all([
      supabase.from('brand_founder').select('full_name,title,biography,vision,image_url').eq('id',1).maybeSingle(),
      supabase.from('team_members').select('id,full_name,position,biography,image_url,sort_order,published').order('sort_order').order('created_at')
    ])
    if(f.error||t.error){setError('Brand profiles could not be loaded.');setLoading(false);return}
    let savedFounder:Founder|null=null
    try{savedFounder=JSON.parse(sessionStorage.getItem('ayos-brand-founder-draft-v1')||'null')}catch{}
    setFounder(savedFounder||f.data||emptyFounder);setMembers(t.data||[]);setLoading(false)
  }
  useEffect(()=>{void load()},[])
  useEffect(()=>{try{const {imageFile:_imageFile,...draft}=founder;sessionStorage.setItem('ayos-brand-founder-draft-v1',JSON.stringify(draft))}catch{}},[founder])
  useEffect(()=>{try{const {imageFile:_imageFile,...savedDraft}=draft;sessionStorage.setItem('ayos-brand-team-draft-v1',JSON.stringify(savedDraft))}catch{}},[draft])
  useEffect(()=>{try{if(editing)sessionStorage.setItem(TEAM_EDITING_KEY,editing);else sessionStorage.removeItem(TEAM_EDITING_KEY)}catch{}},[editing])
  // Android can recreate this page while its system photo picker is open.
  // Persist the real File objects in IndexedDB, matching Products and Categories.
  useEffect(()=>{
    let active=true
    void Promise.all([loadBrandFile(FOUNDER_FILE_KEY),loadBrandFile(TEAM_FILE_KEY)]).then(([founderFile,teamFile])=>{
      if(!active)return
      if(founderFile?.size){setFounder(f=>({...f,imageFile:founderFile}));setPhotoPreview('founder',founderFile)}
      if(teamFile?.size){setDraft(d=>({...d,imageFile:teamFile}));setPhotoPreview('team',teamFile)}
    }).catch(()=>{})
    return ()=>{active=false}
  },[])
  // Keep preview URLs alive for the full lifetime of the selected file.
  // Revoke only when replacing/clearing a preview or when leaving this page.
  useEffect(()=>()=>{if(founderPreviewUrlRef.current)URL.revokeObjectURL(founderPreviewUrlRef.current);if(memberPreviewUrlRef.current)URL.revokeObjectURL(memberPreviewUrlRef.current)},[])

  function choosePhoto(file:File|null,kind:'founder'|'team'){
    if(!file)return
    if(!getBrandImageMime(file)||file.size>8*1024*1024){
      setError('Choose a JPEG, PNG or WebP image smaller than 8 MB.')
      return
    }
    setError('')
    const status=kind==='founder'?setFounderPhotoStatus:setMemberPhotoStatus
    status(`File received: ${file.name || 'image file'} · ${(file.size/1024).toFixed(0)} KB · ${getBrandImageMime(file)}. Preparing preview…`)
    const key=kind==='founder'?FOUNDER_FILE_KEY:TEAM_FILE_KEY
    if(kind==='founder')setFounder(f=>({...f,imageFile:file}))
    else setDraft(d=>({...d,imageFile:file}))
    setPhotoPreview(kind,file)
    void saveBrandFile(key,file).catch((cause)=>{const detail=cause instanceof Error?cause.message:'Unknown local storage error';status(`Preview created, but local file preservation failed: ${detail}`)})
  }

  async function upload(file:File,folder:'founder'|'team'){
    if(!supabase) throw new Error('Supabase is unavailable.')
    const mimeType=getBrandImageMime(file)
    if(!mimeType) throw new Error('Choose a JPEG, PNG or WebP image.')
    if(file.size>8*1024*1024) throw new Error('Images must be 8 MB or smaller.')
    const ext=mimeType==='image/jpeg'?'jpg':mimeType.split('/')[1]
    const path=`brand/${folder}/${crypto.randomUUID()}.${ext}`
    const {error}=await supabase.storage.from('product-images').upload(path,file,{contentType:mimeType,cacheControl:'3600',upsert:false})
    if(error) throw error
    return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
  }

  async function saveFounder(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase)return
    setBusy(true);setError('');setMessage('')
    try{
      let image_url=founder.image_url
      if(founder.imageFile){setFounderPhotoStatus('Uploading founder portrait to storage…');image_url=await upload(founder.imageFile,'founder');setFounderPhotoStatus('Portrait uploaded successfully. Saving founder profile…')}
      const next={full_name:founder.full_name.trim(),title:founder.title.trim(),biography:founder.biography.trim(),vision:founder.vision.trim(),image_url}
      const {error}=await supabase.from('brand_founder').upsert({id:1,...next,updated_at:new Date().toISOString()})
      if(error)throw error
      setFounder(next);try{sessionStorage.removeItem('ayos-brand-founder-draft-v1')}catch{}clearPhotoPreview('founder');await clearBrandFile(FOUNDER_FILE_KEY);setFounderPhotoStatus('Founder profile and photograph saved successfully.');setMessage('Founder profile saved.')
    }catch(cause){setError(cause instanceof Error?cause.message:'Founder profile could not be saved.')}
    finally{setBusy(false)}
  }

  async function saveMember(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!supabase)return
    setBusy(true);setError('');setMessage('')
    try{
      let image_url=draft.image_url
      if(draft.imageFile){setMemberPhotoStatus('Uploading team photograph to storage…');image_url=await upload(draft.imageFile,'team');setMemberPhotoStatus('Photograph uploaded successfully. Saving team profile…')}
      const values={full_name:draft.full_name.trim(),position:draft.position.trim(),biography:draft.biography.trim(),image_url,sort_order:Number(draft.sort_order||0),published:draft.published,updated_at:new Date().toISOString()}
      if(!values.full_name)throw new Error('Enter the team member name.')
      const result=editing
        ? await supabase.from('team_members').update(values).eq('id',editing)
        : await supabase.from('team_members').insert(values)
      if(result.error)throw result.error
      setDraft({...emptyMember});try{sessionStorage.removeItem('ayos-brand-team-draft-v1');sessionStorage.removeItem(TEAM_EDITING_KEY)}catch{}clearPhotoPreview('team');await clearBrandFile(TEAM_FILE_KEY);setMemberPhotoStatus('Team profile and photograph saved successfully.');setEditing(null);setMessage(editing?'Team member updated.':'Team member added.')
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
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" id="founder-name" name="full_name" value={founder.full_name} onChange={event=>{const value=event.currentTarget.value;setFounder(f=>({...f,full_name:value}))}}/><Field label="Title" id="founder-title" name="title" value={founder.title} onChange={event=>{const value=event.currentTarget.value;setFounder(f=>({...f,title:value}))}}/></div>
          <label className="block"><span className="label">Founder biography</span><textarea name="biography" value={founder.biography} onChange={e=>{const value=e.currentTarget.value;setFounder(f=>({...f,biography:value}))}} rows={5} className="field min-h-32 resize-y"/></label>
          <label className="block"><span className="label">Founder vision / signature message</span><textarea name="vision" value={founder.vision} onChange={e=>{const value=e.currentTarget.value;setFounder(f=>({...f,vision:value}))}} rows={3} className="field min-h-24 resize-y"/></label>
          <div>
            <span className="label">Portrait photograph</span>
            <div className="mt-2 rounded-xl border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] p-3">
              <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ImagePlus size={17}/> Select founder portrait</label>
              <input name="photo" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={busy} className="field block h-auto w-full cursor-pointer p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent)] file:px-3 file:py-2 file:font-semibold file:text-[#071a35]" aria-label="Select founder portrait from your device" onClick={()=>{setFounderPhotoStatus('Waiting for Android to return the selected photograph…');try{const {imageFile:_imageFile,...savedFounder}=founder;sessionStorage.setItem('ayos-brand-founder-draft-v1',JSON.stringify(savedFounder))}catch{}}} onChange={(event)=>{const selected=Array.from(event.currentTarget.files||[])[0];if(!selected){setFounderPhotoStatus('Android returned without attaching a file. The browser did not deliver a selected image.');return}choosePhoto(selected,'founder')}}/>
              <p className="mt-2 text-xs text-muted">{founder.imageFile ? 'The app received: '+founder.imageFile.name : 'Choose a JPEG, PNG or WebP photo. The app will confirm the filename here when it receives it.'}{founderPhotoStatus&&<span className="mt-1 block" role="status">{founderPhotoStatus}</span>}</p>
            </div>
            <div className="mt-3 flex min-h-36 max-w-sm items-center rounded-xl border border-line bg-black/10 p-2">{founderPreview||founder.image_url?<img src={founderPreview||founder.image_url} alt="Founder portrait preview" className="h-36 w-28 rounded-xl object-cover" onLoad={()=>setFounderPhotoStatus('Preview image loaded successfully.') } onError={()=>setFounderPhotoStatus('A file was received, but the browser could not decode its image preview. Choose a standard JPG, PNG or WebP image.')} />:<p className="w-full text-center text-sm text-muted">No founder portrait selected</p>}</div>
            <p className="mt-2 text-xs text-muted">JPEG, PNG or WebP · maximum 8 MB.</p>
          </div>
          <button className="btn btn-primary" disabled={busy}>{busy?<Loader2 size={17} className="animate-spin"/>:<Save size={17}/>} Save founder profile</button>
        </form>
      </section>
      <section className="space-y-4"><div><p className="eyebrow">The people behind the craft</p><h2 className="display mt-1 text-3xl">Team members</h2></div>
        {members.length?members.map(member=><article key={member.id} className="glass flex flex-wrap items-center gap-4 p-4">{member.image_url?<img src={member.image_url} alt="" className="h-20 w-16 rounded-xl object-cover"/>:<span className="icon-btn"><Users/></span>}<div className="min-w-0 flex-1"><p className="font-semibold">{member.full_name}</p><p className="text-xs text-muted">{member.position} · {member.published?'Published':'Hidden'}</p></div><button type="button" className="btn btn-glass !min-h-10" onClick={()=>editMember(member)}>Edit</button><button type="button" className="icon-btn text-rose-400" aria-label={`Remove ${member.full_name}`} disabled={busy} onClick={()=>void removeMember(member.id)}><Trash2 size={16}/></button></article>):<div className="glass p-6 text-sm text-muted">No team profiles have been added yet.</div>}
      </section>
      <section className="glass p-5 sm:p-7"><div className="mb-5"><p className="eyebrow">{editing?'Update profile':'Grow the team story'}</p><h2 className="display mt-1 text-3xl">{editing?'Edit team member':'Add a team member'}</h2></div>
        <form onSubmit={saveMember} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2"><Field label="Full name" id="member-name" name="full_name" value={draft.full_name} onChange={event=>{const value=event.currentTarget.value;setDraft(d=>({...d,full_name:value}))}} required/><Field label="Position / specialty" id="member-position" name="position" value={draft.position} onChange={event=>{const value=event.currentTarget.value;setDraft(d=>({...d,position:value}))}}/></div>
          <label className="block"><span className="label">Short biography</span><textarea name="biography" value={draft.biography} onChange={e=>{const value=e.currentTarget.value;setDraft(d=>({...d,biography:value}))}} rows={4} className="field min-h-28 resize-y"/></label>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="label">Profile photograph</span>
              <div className="mt-2 rounded-xl border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] p-3">
                <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ImagePlus size={17}/> Select team member photograph</label>
                <input name="photo" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" disabled={busy} className="field block h-auto w-full cursor-pointer p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent)] file:px-3 file:py-2 file:font-semibold file:text-[#071a35]" aria-label="Select team member photograph from your device" onClick={()=>{setMemberPhotoStatus('Waiting for Android to return the selected photograph…');try{const {imageFile:_imageFile,...savedDraft}=draft;sessionStorage.setItem('ayos-brand-team-draft-v1',JSON.stringify(savedDraft));if(editing)sessionStorage.setItem(TEAM_EDITING_KEY,editing)}catch{}}} onChange={(event)=>{const selected=Array.from(event.currentTarget.files||[])[0];if(!selected){setMemberPhotoStatus('Android returned without attaching a file. The browser did not deliver a selected image.');return}choosePhoto(selected,'team')}}/>
                <p className="mt-2 text-xs text-muted">{draft.imageFile ? 'The app received: '+draft.imageFile.name : 'Choose a JPEG, PNG or WebP photo. The app will confirm the filename here when it receives it.'}</p>
              </div>
              <div className="mt-3 flex min-h-32 max-w-sm items-center rounded-xl border border-line bg-black/10 p-2">{memberPreview||draft.image_url?<img src={memberPreview||draft.image_url} alt="Team member portrait preview" className="h-32 w-24 rounded-xl object-cover" onLoad={()=>setMemberPhotoStatus('Preview image loaded successfully.')} onError={()=>setMemberPhotoStatus('A file was received, but the browser could not decode its image preview. Choose a standard JPG, PNG or WebP image.')} />:<p className="w-full text-center text-sm text-muted">No team photograph selected</p>}</div>
              <p className="mt-2 text-xs text-muted">JPEG, PNG or WebP · maximum 8 MB.</p>
            </div>
            <Field label="Display order" id="member-order" name="sort_order" type="number" value={String(draft.sort_order)} onChange={v=>setDraft(d=>({...d,sort_order:Number(v)||0}))}/>
          </div>
          <label className="flex items-center gap-2 text-sm"><input name="published" type="checkbox" checked={draft.published} onChange={e=>setDraft(d=>({...d,published:e.target.checked}))} className="h-4 w-4 accent-[var(--accent)]"/> Publish this profile publicly</label>
          <div className="flex flex-wrap gap-2"><button className="btn btn-primary" disabled={busy}>{busy?<Loader2 size={17} className="animate-spin"/>:<Plus size={17}/>} {editing?'Save changes':'Add team member'}</button>{editing&&<button type="button" className="btn btn-glass" onClick={()=>{setEditing(null);try{sessionStorage.removeItem(TEAM_EDITING_KEY);sessionStorage.removeItem('ayos-brand-team-draft-v1')}catch{}setDraft({...emptyMember});setMemberPreview('');void clearBrandFile(TEAM_FILE_KEY)}}>Cancel edit</button>}</div>
        </form>
      </section>
    </>}
  </div>
}
