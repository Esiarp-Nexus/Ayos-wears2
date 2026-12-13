import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, Pencil, Plus, Trash2, X } from 'lucide-react'
import type { Category, Collection } from '@/data/fixtures'
import { Photo } from '@/components/Photo'
import { useStore } from '@/lib/store'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'

export const Route = createFileRoute('/admin/categories')({
  head: () => seo({ title: 'Category Management', description: 'Manage AYO’S WEARS categories.', path: '/admin/categories', noindex: true }),
  component: AdminCategories,
})

type CategoryEditor = {
  id?: string
  name: string
  slug: string
  collection: Collection
  blurb: string
  image: string
  imageFile?: File
}

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const mimeByExtension: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

function getImageMime(file: File) {
  if (imageTypes.includes(file.type)) return file.type
  return mimeByExtension[file.name.split('.').pop()?.toLowerCase() || ''] || ''
}


const CATEGORY_DRAFT_KEY = 'ayos-wears-admin-category-draft-v1'
const CATEGORY_FILES_DB = 'ayos-wears-admin-files'
const CATEGORY_FILES_STORE = 'drafts'
const CATEGORY_FILES_KEY = 'selected-category-file'

function readSavedCategoryDraft(): CategoryEditor | null {
  try {
    const saved = sessionStorage.getItem(CATEGORY_DRAFT_KEY)
    return saved ? JSON.parse(saved) as CategoryEditor : null
  } catch { return null }
}

function openCategoryFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(CATEGORY_FILES_DB, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(CATEGORY_FILES_STORE)) request.result.createObjectStore(CATEGORY_FILES_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open local image storage.'))
  })
}

async function saveCategoryFile(file: File) {
  const db = await openCategoryFilesDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CATEGORY_FILES_STORE, 'readwrite')
    tx.objectStore(CATEGORY_FILES_STORE).put(file, CATEGORY_FILES_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Could not preserve selected category photo.'))
    tx.onabort = () => reject(tx.error || new Error('Saving selected category photo was interrupted.'))
  })
  db.close()
}

async function loadCategoryFile(): Promise<File | null> {
  const db = await openCategoryFilesDb()
  const file = await new Promise<File | null>((resolve, reject) => {
    const request = db.transaction(CATEGORY_FILES_STORE, 'readonly').objectStore(CATEGORY_FILES_STORE).get(CATEGORY_FILES_KEY)
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result as File : null)
    request.onerror = () => reject(request.error || new Error('Could not restore selected category photo.'))
  })
  db.close()
  return file
}

async function clearCategoryFile() {
  const db = await openCategoryFilesDb()
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CATEGORY_FILES_STORE, 'readwrite')
    tx.objectStore(CATEGORY_FILES_STORE).delete(CATEGORY_FILES_KEY)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error || new Error('Could not clear saved category photo.'))
  })
  db.close()
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function AdminCategories() {
  const { categories: storefrontCategories, refreshStorefront } = useStore()
  const [items, setItems] = useState<Category[]>(isPreviewMode ? storefrontCategories : [])
  const [editor, setEditor] = useState<CategoryEditor | null>(() => typeof window === 'undefined' ? null : readSavedCategoryDraft())
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [busy, setBusy] = useState(false)
  const [imagePreview, setImagePreview] = useState('')
  const imagePreviewUrlRef = useRef<string | null>(null)
  function clearImagePreview() {
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current)
    imagePreviewUrlRef.current = null
    setImagePreview('')
  }
  function setSelectedCategoryImage(file: File) {
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current)
    const url = URL.createObjectURL(file)
    imagePreviewUrlRef.current = url
    setImagePreview(url)
    setEditor((current) => current ? { ...current, imageFile: file } : current)
    void saveCategoryFile(file).catch(() => setError('The photo preview is ready, but this phone could not preserve the selected file. Keep this page open until the category is saved.'))
  }
  useEffect(() => () => {
    if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current)
  }, [])

  // Preserve the actual selected File outside React state, matching product uploads.
  // Android can suspend/recreate this page while its system file picker is open.
  useEffect(() => {
    if (!editor) return
    let active = true
    void loadCategoryFile().then((file) => {
      if (!active || !file || file.size <= 0) return
      setEditor((current) => current ? { ...current, imageFile: file } : current)
      if (imagePreviewUrlRef.current) URL.revokeObjectURL(imagePreviewUrlRef.current)
      const url = URL.createObjectURL(file)
      imagePreviewUrlRef.current = url
      setImagePreview(url)
    }).catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!editor) return
    try {
      const { imageFile: _imageFile, ...draft } = editor
      sessionStorage.setItem(CATEGORY_DRAFT_KEY, JSON.stringify(draft))
    } catch { /* Keep editor usable if browser storage is unavailable. */ }
  }, [editor])

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false)
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setLoading(false)
      return
    }
    void supabase
      .from('categories')
      .select('id, slug, name, collection, image, blurb')
      .order('name')
      .then(({ data, error: loadError }) => {
        if (loadError) {
          setError(loadError.message)
          setLoading(false)
          return
        }
        setItems((data || []).map((row) => ({
          id: row.id,
          slug: row.slug,
          name: row.name,
          collection: row.collection as Collection,
          image: row.image || '',
          blurb: row.blurb || '',
        })))
        setLoading(false)
      })
  }, [])


  function closeEditor() {
    clearImagePreview()
    setEditor(null)
    void clearCategoryFile().catch(() => {})
    try { sessionStorage.removeItem(CATEGORY_DRAFT_KEY) } catch { /* storage may be disabled */ }
  }

  function openEditor(category?: Category) {
    clearImagePreview()
    setError('')
    setEditor(category
      ? { id: category.id, name: category.name, slug: category.slug, collection: category.collection, blurb: category.blurb, image: category.image }
      : { name: '', slug: '', collection: 'men', blurb: '', image: '' })
  }

  async function saveCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const name = editor.name.trim()
    const slug = slugify(editor.slug || name)
    if (name.length < 2 || !slug) {
      setError('Enter a category name and a valid URL slug.')
      return
    }
    if (editor.imageFile && (!getImageMime(editor.imageFile) || editor.imageFile.size > 8 * 1024 * 1024)) {
      setError('Choose a JPEG, PNG or WebP image smaller than 8 MB.')
      return
    }

    setBusy(true)
    setError('')
    if (!isSupabaseConfigured) {
      const localImage = editor.imageFile ? URL.createObjectURL(editor.imageFile) : editor.image
      const saved: Category = { id: editor.id || crypto.randomUUID(), name, slug, collection: editor.collection, blurb: editor.blurb.trim(), image: localImage }
      setItems((current) => editor.id ? current.map((item) => item.id === editor.id ? saved : item) : [...current, saved])
      closeEditor()
      setBusy(false)
      return
    }

    const supabase = getSupabaseClient()
    if (!supabase) {
      setError('Supabase is unavailable.')
      setBusy(false)
      return
    }

    let categoryId = editor.id
    const fields = { name, slug, collection: editor.collection, blurb: editor.blurb.trim() }
    if (categoryId) {
      const { error: updateError } = await supabase.from('categories').update(fields).eq('id', categoryId)
      if (updateError) {
        setError(updateError.message)
        setBusy(false)
        return
      }
    } else {
      const { data, error: insertError } = await supabase.from('categories').insert({ ...fields, image: '' }).select('id').single()
      if (insertError || !data) {
        setError(insertError?.message || 'The category could not be created.')
        setBusy(false)
        return
      }
      categoryId = data.id
      setEditor((current) => current ? { ...current, id: data.id } : current)
    }
    if (!categoryId) {
      setError('The category could not be saved.')
      setBusy(false)
      return
    }
    const savedCategoryId = categoryId

    let image = editor.image
    if (editor.imageFile) {
      const mimeType = getImageMime(editor.imageFile)
      const extension = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1]
      const path = `categories/${savedCategoryId}/${crypto.randomUUID()}.${extension}`
      let uploadErrorMessage = ''
      try {
        const { error: uploadError } = await supabase.storage.from('product-images').upload(path, editor.imageFile, {
          contentType: mimeType,
          cacheControl: '3600',
          upsert: false,
        })
        uploadErrorMessage = uploadError?.message || ''
      } catch (uploadFailure) {
        uploadErrorMessage = uploadFailure instanceof Error ? uploadFailure.message : 'A network error interrupted the upload.'
      }
      if (uploadErrorMessage) {
        setError(`Category details were saved, but the selected photograph failed to upload: ${uploadErrorMessage}. Your selected image is still in this editor; check your connection and try Save category again.`)
        setBusy(false)
        await refreshStorefront()
        return
      }
      image = supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
      const { error: imageUpdateError } = await supabase.from('categories').update({ image }).eq('id', savedCategoryId)
      if (imageUpdateError) {
        setError(`Category saved, but its image URL could not be updated: ${imageUpdateError.message}`)
        setBusy(false)
        await refreshStorefront()
        return
      }
    }

    const saved: Category = { id: savedCategoryId, ...fields, image }
    setItems((current) => editor.id ? current.map((item) => item.id === savedCategoryId ? saved : item) : [...current, saved])
    closeEditor()
    setBusy(false)
    await refreshStorefront()
  }

  async function remove(category: Category) {
    if (!isSupabaseConfigured) {
      if (!window.confirm(`Delete ${category.name}?`)) return
      setItems((current) => current.filter((item) => item.id !== category.id))
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return setError('Supabase is unavailable.')
    setError('')
    const { count, error: countError } = await supabase.from('products').select('id', { count: 'exact', head: true }).eq('category_id', category.id)
    if (countError) return setError(countError.message)
    const productCount = count || 0
    if (!window.confirm(`Delete ${category.name}? ${productCount ? `${productCount} product${productCount === 1 ? '' : 's'} will remain in the catalogue without a category.` : 'This cannot be undone.'}`)) return
    const { error: deleteError } = await supabase.from('categories').delete().eq('id', category.id)
    if (deleteError) return setError(deleteError.message)
    setItems((current) => current.filter((item) => item.id !== category.id))
    await refreshStorefront()
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Catalogue</p><h1 className="display mt-2 text-5xl">Categories</h1></div><button type="button" className="btn btn-primary" onClick={() => openEditor()}><Plus size={16} /> Add category</button></header>
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((category) => (
          <article key={category.id} className="glass overflow-hidden">
            <div className="aspect-[16/9] overflow-hidden bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">{category.image ? <Photo src={category.image} alt={`${category.name} collection`} widths={[480]} sizes="(min-width: 1024px) 33vw, 100vw" ratio={16 / 9} position="top" /> : <div className="grid h-full place-items-center p-4 text-center text-xs text-muted">No category photo uploaded</div>}</div>
            <div className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0"><p className="font-bold">{category.name}</p><p className="mt-1 text-xs text-muted">{category.collection} · {category.slug}</p><p className="mt-2 text-sm text-muted">{category.blurb || 'No description'}</p></div>
              <div className="flex shrink-0"><button type="button" className="icon-btn !h-9 !w-9" aria-label={`Edit ${category.name}`} onClick={() => openEditor(category)}><Pencil size={15} /></button><button type="button" className="icon-btn !h-9 !w-9 text-rose-400" aria-label={`Delete ${category.name}`} onClick={() => remove(category)}><Trash2 size={15} /></button></div>
            </div>
          </article>
        ))}
        {loading && <p role="status" className="col-span-full py-10 text-center text-sm text-muted">Loading categories…</p>}
        {!loading && !items.length && <p className="col-span-full py-10 text-center text-sm text-muted">No categories yet.</p>}
      </div>

      {editor && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#04122a]/70 p-3 backdrop-blur-sm sm:items-center sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="category-editor-title" className="glass glass-strong max-h-[92dvh] w-full max-w-2xl overflow-y-auto p-5 sm:p-7">
            <header className="mb-5 flex items-center justify-between"><div><p className="eyebrow">Storefront category</p><h2 id="category-editor-title" className="display mt-1 text-3xl">{editor.id ? 'Edit category' : 'New category'}</h2></div><button type="button" className="icon-btn" onClick={closeEditor} aria-label="Close editor"><X size={18} /></button></header>
            <form onSubmit={saveCategory} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="label">Category name</span><input className="field" value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value })} required maxLength={100} /></label>
                <label className="block"><span className="label">URL slug</span><input className="field" value={editor.slug} onChange={(event) => setEditor({ ...editor, slug: event.target.value })} placeholder={slugify(editor.name)} maxLength={100} /></label>
                <label className="block"><span className="label">Collection</span><select className="field" value={editor.collection} onChange={(event) => setEditor({ ...editor, collection: event.target.value as Collection })}><option value="men">Men</option><option value="women">Women</option></select></label>
                <label className="block"><span className="label">Description</span><input className="field" value={editor.blurb} onChange={(event) => setEditor({ ...editor, blurb: event.target.value })} maxLength={300} /></label>
              </div>
              <div>
                <span className="label">Category photograph</span>
                <div className="mt-2 rounded-xl border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] p-3">
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ImagePlus size={17} /> Select category photograph</label>
                  <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} className="field block h-auto w-full cursor-pointer p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent)] file:px-3 file:py-2 file:font-semibold file:text-[#071a35]" aria-label="Select category photograph from your device" onChange={(event) => {
                    const selected = event.currentTarget.files?.[0]
                    if (!selected) {
                      setError('Your phone returned no image to the page. Reopen the picker and choose an image file.')
                      return
                    }
                    if (!getImageMime(selected) || selected.size > 8 * 1024 * 1024) {
                      setError('Choose a JPEG, PNG or WebP image smaller than 8 MB.')
                      return
                    }
                    setError('')
                    setSelectedCategoryImage(selected)
                  }} />
                  <p className="mt-2 text-xs text-muted">{editor.imageFile ? "The app received: " + editor.imageFile.name : "Choose an image from your phone. The app will confirm the filename here when it receives it."}</p>
                </div>
                <div className="mt-3 aspect-[16/9] max-w-sm overflow-hidden rounded-xl border border-line bg-black/10">{imagePreview ? <img src={imagePreview} alt="Selected category photograph preview" className="h-full w-full object-cover" /> : editor.image ? <Photo src={editor.image} alt="Current category image" widths={[480]} sizes="100vw" ratio={16 / 9} position="top" /> : <div className="grid h-full place-items-center text-sm text-muted">No category photo selected</div>}</div>
                {editor.imageFile && <p className="mt-2 text-xs text-muted">Selected: {editor.imageFile.name}</p>}
                <p className="mt-2 text-xs text-muted">JPEG, PNG or WebP · maximum 8 MB. Replacing an image leaves existing stored files untouched.</p>
              </div>
              {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
              <div className="flex justify-end gap-2"><button type="button" className="btn btn-glass" onClick={closeEditor} disabled={busy}>Cancel</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save category'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
