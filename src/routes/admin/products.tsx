import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ImagePlus, Pencil, Plus, Search, Trash2, X } from 'lucide-react'
import { Photo } from '@/components/Photo'
import { products as previewProducts, type Category, type Product } from '@/data/fixtures'
import { formatNaira } from '@/lib/format'
import { seo } from '@/lib/seo'
import { getSupabaseClient, isPreviewMode, isSupabaseConfigured } from '@/lib/supabase'
import { useStore } from '@/lib/store'

export const Route = createFileRoute('/admin/products')({
  head: () => seo({ title: 'Product Management', description: 'Manage AYO’S WEARS products.', path: '/admin/products', noindex: true }),
  component: AdminProducts,
})

type ProductImage = { id: string; path: string; url: string }
const PRODUCT_DRAFT_KEY = 'ayos-wears-admin-product-draft-v1'

 type ProductEditor = {
  id?: string
  name: string
  slug: string
  categoryId: string
  price: string
  description: string
  details: string
  sizes: string
  styles: string
  available: boolean
  featured: boolean
  newArrival: boolean
  popular: boolean
  notifyCustomers: boolean
  images: ProductImage[]
  files: File[]
}

const imageTypes = ['image/jpeg', 'image/png', 'image/webp']
const imageLimit = 8 * 1024 * 1024
const mimeByExtension: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }

function getImageMime(file: File) {
  if (imageTypes.includes(file.type)) return file.type
  const extension = file.name.split('.').pop()?.toLowerCase() || ''
  return mimeByExtension[extension] || ''
}

function readSavedProductDraft(): ProductEditor | null {
  try {
    const saved = sessionStorage.getItem(PRODUCT_DRAFT_KEY)
    if (!saved) return null
    const draft = JSON.parse(saved) as Omit<ProductEditor, 'files'>
    return { ...draft, notifyCustomers: draft.notifyCustomers ?? false, files: [] }
  } catch {
    return null
  }
}

const PRODUCT_FILES_DB = 'ayos-wears-admin-files'
const PRODUCT_FILES_STORE = 'drafts'
const PRODUCT_FILES_KEY = 'selected-product-files'

function openProductFilesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PRODUCT_FILES_DB, 1)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(PRODUCT_FILES_STORE)) db.createObjectStore(PRODUCT_FILES_STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open local image storage.'))
  })
}

async function saveProductFiles(files: File[]) {
  const db = await openProductFilesDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PRODUCT_FILES_STORE, 'readwrite')
    transaction.objectStore(PRODUCT_FILES_STORE).put(files, PRODUCT_FILES_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Could not preserve selected photographs.'))
    transaction.onabort = () => reject(transaction.error || new Error('Saving selected photographs was interrupted.'))
  })
  db.close()
}

async function loadProductFiles(): Promise<File[]> {
  const db = await openProductFilesDb()
  const files = await new Promise<File[]>((resolve, reject) => {
    const request = db.transaction(PRODUCT_FILES_STORE, 'readonly').objectStore(PRODUCT_FILES_STORE).get(PRODUCT_FILES_KEY)
    request.onsuccess = () => resolve(Array.isArray(request.result) ? request.result as File[] : [])
    request.onerror = () => reject(request.error || new Error('Could not restore selected photographs.'))
  })
  db.close()
  return files
}

async function clearProductFiles() {
  const db = await openProductFilesDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(PRODUCT_FILES_STORE, 'readwrite')
    transaction.objectStore(PRODUCT_FILES_STORE).delete(PRODUCT_FILES_KEY)
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error || new Error('Could not clear saved photographs.'))
  })
  db.close()
}

function slugify(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function lines(value: string) {
  return value.split('\n').map((entry) => entry.trim()).filter(Boolean)
}

function AdminProducts() {
  const { categories, refreshStorefront } = useStore()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<Product[]>(isPreviewMode ? previewProducts : [])
  const [imageRecords, setImageRecords] = useState<Record<string, ProductImage[]>>({})
  const [editor, setEditor] = useState<ProductEditor | null>(() => typeof window === 'undefined' ? null : readSavedProductDraft())
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [previews, setPreviews] = useState<Array<{ file: File; url: string }>>([])
  const previewUrlsRef = useRef(new Set<string>())
  // Keep preview URLs alive for the entire time their selected files remain attached.
  useEffect(() => () => {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrlsRef.current.clear()
  }, [])
  const productImageInputRef = useRef<HTMLInputElement>(null)

  // Android may suspend or recreate the page while its system file picker is open.
  // Keep the actual File objects in IndexedDB so the editor can restore them.
  useEffect(() => {
    if (!editor) return
    let active = true
    void loadProductFiles().then((files) => {
      if (!active || !files.length) return
      const restored = files.filter((file) => file instanceof Blob && file.size > 0)
      if (!restored.length) return
      setEditor((current) => current ? { ...current, files: restored } : current)
      const restoredPreviews = restored.map((file) => {
        const url = URL.createObjectURL(file)
        previewUrlsRef.current.add(url)
        return { file, url }
      })
      setPreviews(restoredPreviews)
    }).catch(() => {
      // The editor remains usable if IndexedDB is unavailable.
    })
    return () => { active = false }
  }, [])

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
      .from('products')
      .select('id, slug, name, category_id, price, description, details, sizes, styles, available, featured, new_arrival, popular, created_at, product_images(id, path, sort_order)')
      .order('created_at', { ascending: false })
      .then(({ data, error: loadError }) => {
        if (loadError) {
          setError(loadError.message)
          setLoading(false)
          return
        }
        if (!data) {
          setLoading(false)
          return
        }
        const mappedImages: Record<string, ProductImage[]> = {}
        const mappedProducts = data.map((row) => {
          const images = (row.product_images as Array<{ id: string; path: string; sort_order: number }> | null) || []
          const orderedImages = [...images]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((image) => ({
              id: image.id,
              path: image.path,
              url: supabase.storage.from('product-images').getPublicUrl(image.path).data.publicUrl,
            }))
          mappedImages[row.id] = orderedImages
          return {
            id: row.id,
            slug: row.slug,
            name: row.name,
            categoryId: row.category_id || '',
            price: row.price,
            images: orderedImages.map((image) => image.url),
            description: row.description || '',
            details: row.details || [],
            sizes: row.sizes || [],
            styles: row.styles || [],
            available: row.available,
            featured: row.featured,
            newArrival: row.new_arrival,
            popular: row.popular,
            createdAt: row.created_at,
          } satisfies Product
        })
        setImageRecords(mappedImages)
        setItems(mappedProducts)
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (!editor) return
    try {
      const { files: _files, ...draft } = editor
      sessionStorage.setItem(PRODUCT_DRAFT_KEY, JSON.stringify(draft))
    } catch {
      // Keep the editor usable if browser storage is unavailable or full.
    }
  }, [editor])

  function closeEditor() {
    previewUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    previewUrlsRef.current.clear()
    setPreviews([])
    setEditor(null)
    void clearProductFiles().catch(() => {})
    try { sessionStorage.removeItem(PRODUCT_DRAFT_KEY) } catch { /* storage may be disabled */ }
  }


  const filtered = useMemo(() => items.filter((item) => item.name.toLowerCase().includes(query.toLowerCase()) || item.slug.includes(query.toLowerCase())), [items, query])

  function openEditor(product?: Product) {
    setError('')
    setEditor(product ? {
      id: product.id,
      name: product.name,
      slug: product.slug,
      categoryId: product.categoryId,
      price: String(product.price),
      description: product.description,
      details: product.details.join('\n'),
      sizes: product.sizes.join('\n'),
      styles: product.styles.join('\n'),
      available: product.available,
      featured: product.featured,
      newArrival: product.newArrival,
      popular: product.popular,
      notifyCustomers: false,
      images: imageRecords[product.id] || product.images.map((url, index) => ({ id: `preview-${index}`, path: '', url })),
      files: [],
    } : {
      name: '',
      slug: '',
      categoryId: '',
      price: '',
      description: '',
      details: '',
      sizes: '',
      styles: '',
      available: true,
      featured: false,
      newArrival: false,
      popular: false,
      notifyCustomers: false,
      images: [],
      files: [],
    })
  }

  async function saveProduct(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editor) return
    const previousProduct = editor.id ? items.find((item) => item.id === editor.id) : undefined
    const name = editor.name.trim()
    const slug = slugify(editor.slug || name)
    const price = Number(editor.price)
    if (name.length < 2 || !slug) return setError('Enter a product name and valid URL slug.')
    if (!Number.isSafeInteger(price) || price < 0 || price > 2_147_483_647) return setError('Enter a whole-number price between ₦0 and ₦2,147,483,647.')
    const invalidFile = editor.files.find((file) => !getImageMime(file) || file.size > imageLimit)
    if (invalidFile) return setError('Every photograph must be JPEG, PNG or WebP and smaller than 8 MB.')
    if (!editor.images.length && !editor.files.length) {
      return setError('No product photograph is attached. Please choose a JPEG, PNG or WebP image and wait for its preview before saving. The homepage image is only a placeholder, not your product photo.')
    }

    setBusy(true)
    setError('')
    const timestamp = new Date().toISOString()
    const fields = {
      name,
      slug,
      category_id: editor.categoryId || null,
      price,
      description: editor.description.trim(),
      details: lines(editor.details),
      sizes: lines(editor.sizes),
      styles: lines(editor.styles),
      available: editor.available,
      featured: editor.featured,
      new_arrival: editor.newArrival,
      popular: editor.popular,
    }

    if (!isSupabaseConfigured) {
      const id = editor.id || crypto.randomUUID()
      const localImages = [...editor.images.map((image) => image.url), ...previews.map(({ url }) => url)]
      const saved: Product = {
        id, slug, name, categoryId: editor.categoryId, price, images: localImages,
        description: fields.description, details: fields.details, sizes: fields.sizes, styles: fields.styles,
        available: editor.available, featured: editor.featured, newArrival: editor.newArrival, popular: editor.popular,
        createdAt: items.find((item) => item.id === id)?.createdAt || timestamp,
      }
      setItems((current) => editor.id ? current.map((item) => item.id === id ? saved : item) : [saved, ...current])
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

    let productId = editor.id
    if (productId) {
      const { error: updateError } = await supabase.from('products').update(fields).eq('id', productId)
      if (updateError) {
        setError(updateError.message)
        setBusy(false)
        return
      }
    } else {
      const { data, error: insertError } = await supabase.from('products').insert(fields).select('id').single()
      if (insertError || !data) {
        setError(insertError?.message || 'The product could not be created.')
        setBusy(false)
        return
      }
      productId = data.id
      setEditor((current) => current ? { ...current, id: data.id } : current)
    }
    if (!productId) {
      setError('The product could not be saved.')
      setBusy(false)
      return
    }
    const savedProductId = productId

    const uploadedPaths: string[] = []
    const uploadedImages: ProductImage[] = []
    for (const [index, file] of editor.files.entries()) {
      const mimeType = getImageMime(file)
      const extension = mimeType.split('/')[1] === 'jpeg' ? 'jpg' : mimeType.split('/')[1]
      const path = `products/${savedProductId}/${crypto.randomUUID()}.${extension}`
      let uploadErrorMessage = ''
      // Mobile browsers can briefly drop a Storage request when the page is
      // backgrounded or the radio changes. Retry transient failures before
      // leaving the product as a draft.
      for (let attempt = 1; attempt <= 3; attempt += 1) {
        try {
          const { error: uploadError } = await supabase.storage.from('product-images').upload(path, file, {
            contentType: mimeType,
            cacheControl: '3600',
            upsert: false,
          })
          uploadErrorMessage = uploadError?.message || ''
        } catch (uploadFailure) {
          uploadErrorMessage = uploadFailure instanceof Error ? uploadFailure.message : 'A network error interrupted the upload.'
        }
        if (!uploadErrorMessage) break
        if (attempt < 3) await new Promise((resolve) => window.setTimeout(resolve, attempt * 1200))
      }
      if (uploadErrorMessage) {
        if (uploadedPaths.length) await supabase.storage.from('product-images').remove(uploadedPaths)
        setError(`Product details were saved, but photograph ${index + 1} failed: ${uploadErrorMessage}. Your form details are still saved as a draft; check your connection and try again.`)
        setBusy(false)
        await refreshStorefront()
        return
      }
      uploadedPaths.push(path)
      uploadedImages.push({ id: '', path, url: supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl })
    }

    if (uploadedImages.length) {
      const { data: insertedImages, error: imageInsertError } = await supabase
        .from('product_images')
        .insert(uploadedImages.map((image, index) => ({
          product_id: savedProductId,
          path: image.path,
          alt: name,
          sort_order: editor.images.length + index,
        })))
        .select('id, path')
      if (imageInsertError) {
        await supabase.storage.from('product-images').remove(uploadedPaths)
        setError(`Product details were saved, but image records could not be saved: ${imageInsertError.message}`)
        setBusy(false)
        await refreshStorefront()
        return
      }
      for (const [index, image] of uploadedImages.entries()) image.id = insertedImages?.[index]?.id || ''
    }

    const removedImages = (imageRecords[savedProductId] || []).filter((image) => !editor.images.some((selected) => selected.id === image.id))
    if (removedImages.length) {
      const { error: removeRowsError } = await supabase.from('product_images').delete().in('id', removedImages.map((image) => image.id))
      if (removeRowsError) {
        setError(`Product details were saved, but removed photographs could not be detached: ${removeRowsError.message}`)
        setBusy(false)
        await refreshStorefront()
        return
      }
    }

    const savedImages = [...editor.images, ...uploadedImages]
    const savedProduct: Product = {
      id: savedProductId,
      slug, name, categoryId: editor.categoryId, price,
      images: savedImages.map((image) => image.url),
      description: fields.description,
      details: fields.details,
      sizes: fields.sizes,
      styles: fields.styles,
      available: editor.available,
      featured: editor.featured,
      newArrival: editor.newArrival,
      popular: editor.popular,
      createdAt: items.find((item) => item.id === savedProductId)?.createdAt || timestamp,
    }
    const pushEvent = !editor.id
      ? (editor.available ? (editor.newArrival ? 'new_arrival' : 'new_product') : null)
      : previousProduct && !previousProduct.available && editor.available
        ? 'restock'
        : previousProduct && !previousProduct.newArrival && editor.newArrival && editor.available
          ? 'new_arrival'
          : null

    const notificationEvent = editor.notifyCustomers && editor.available
      ? (pushEvent || 'product_update')
      : null

    if (notificationEvent) {
      const { error: pushError } = await supabase.functions.invoke('product-push', {
        body: { productId: savedProductId, event: notificationEvent },
      })
      if (pushError) {
        console.error('Product saved, but customer push notification delivery failed:', pushError)
        setError('Product saved, but customer notifications could not be sent. Check the push notification setup.')
      }
    }

    setImageRecords((current) => ({ ...current, [savedProductId]: savedImages }))
    setItems((current) => editor.id
      ? current.map((item) => item.id === savedProductId ? savedProduct : item)
      : [savedProduct, ...current])
    closeEditor()
    setBusy(false)
    await refreshStorefront()
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return
    if (!isSupabaseConfigured) {
      setItems((current) => current.filter((item) => item.id !== product.id))
      return
    }
    const supabase = getSupabaseClient()
    if (!supabase) return setError('Supabase is unavailable.')
    setError('')
    const { error: deleteError } = await supabase.from('products').delete().eq('id', product.id)
    if (deleteError) return setError(deleteError.message)
    setItems((current) => current.filter((item) => item.id !== product.id))
    setImageRecords((current) => {
      const next = { ...current }
      delete next[product.id]
      return next
    })
    await refreshStorefront()
  }

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="eyebrow">Catalogue</p><h1 className="display mt-2 text-5xl">Products</h1></div><button type="button" className="btn btn-primary" onClick={() => openEditor()}><Plus size={16} /> Add product</button></header>
      {error && <p role="alert" className="mt-5 rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
      <div className="glass relative mt-6"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" /><input className="field !pl-11" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search products" aria-label="Search products" /></div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((product) => (
          <article key={product.id} className="glass overflow-hidden p-2">
            <div className="aspect-[4/5] overflow-hidden rounded-xl bg-[color-mix(in_srgb,var(--accent)_8%,transparent)]">{product.images[0] ? <Photo src={product.images[0]} alt={product.name} widths={[320]} sizes="25vw" ratio={4 / 5} position="top" /> : <div className="grid h-full place-items-center p-4 text-center text-xs text-muted">No product photo uploaded</div>}</div>
            <div className="p-2"><p className="truncate font-bold">{product.name}</p><p className="mt-1 text-sm text-muted">{formatNaira(product.price)}</p><p className={`mt-1 text-xs ${product.available ? 'text-emerald-400' : 'text-rose-400'}`}>{product.available ? 'Available' : 'Unavailable'}{product.featured ? ' · Featured' : ''}</p><div className="mt-3 flex justify-end"><button type="button" className="icon-btn !h-9 !w-9" aria-label={`Edit ${product.name}`} onClick={() => openEditor(product)}><Pencil size={15} /></button><button type="button" className="icon-btn !h-9 !w-9 text-rose-400" aria-label={`Delete ${product.name}`} onClick={() => deleteProduct(product)}><Trash2 size={15} /></button></div></div>
          </article>
        ))}
        {loading && <p role="status" className="col-span-full py-10 text-center text-sm text-muted">Loading products…</p>}
        {!loading && !filtered.length && <p className="col-span-full py-10 text-center text-sm text-muted">No products match your search.</p>}
      </div>

      {editor && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-[#04122a]/70 p-3 backdrop-blur-sm sm:items-center sm:p-6">
          <section role="dialog" aria-modal="true" aria-labelledby="product-editor-title" className="glass glass-strong max-h-[94dvh] w-full max-w-4xl overflow-y-auto p-5 sm:p-7">
            <header className="mb-5 flex items-center justify-between"><div><p className="eyebrow">Store catalogue</p><h2 id="product-editor-title" className="display mt-1 text-3xl">{editor.id ? 'Edit product' : 'New product'}</h2></div><button type="button" className="icon-btn" onClick={closeEditor} aria-label="Close editor"><X size={18} /></button></header>
            <form onSubmit={saveProduct} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><span className="label">Product name</span><input className="field" value={editor.name} onChange={(event) => setEditor({ ...editor, name: event.target.value, slug: slugify(event.target.value) })} required maxLength={160} /></label>
                <label className="block"><span className="label">URL slug</span><input className="field" value={editor.slug} onChange={(event) => setEditor({ ...editor, slug: event.target.value })} required maxLength={180} /></label>
                <label className="block"><span className="label">Price (NGN)</span><input className="field" type="number" min={0} step={1} value={editor.price} onChange={(event) => setEditor({ ...editor, price: event.target.value })} required /></label>
                <label className="block"><span className="label">Category</span><select className="field" value={editor.categoryId} onChange={(event) => setEditor({ ...editor, categoryId: event.target.value })}><option value="">Uncategorised</option>{categories.map((category: Category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
                <label className="block sm:col-span-2"><span className="label">Description</span><textarea className="field min-h-24 resize-y" value={editor.description} onChange={(event) => setEditor({ ...editor, description: event.target.value })} maxLength={4000} /></label>
                <label className="block"><span className="label">Product details</span><textarea className="field min-h-28 resize-y" value={editor.details} onChange={(event) => setEditor({ ...editor, details: event.target.value })} placeholder="One detail per line" /></label>
                <div className="grid gap-4">
                  <label className="block"><span className="label">Sizes</span><textarea className="field min-h-12 resize-y" value={editor.sizes} onChange={(event) => setEditor({ ...editor, sizes: event.target.value })} placeholder="One size per line" /></label>
                  <label className="block"><span className="label">Styles</span><textarea className="field min-h-12 resize-y" value={editor.styles} onChange={(event) => setEditor({ ...editor, styles: event.target.value })} placeholder="One style per line" /></label>
                </div>
              </div>

              <fieldset className="flex flex-wrap gap-4 border-t border-line pt-4">
                <legend className="label">Storefront status</legend>
                {([
                  ['available', 'Available to order'],
                  ['featured', 'Featured'],
                  ['newArrival', 'New arrival'],
                  ['popular', 'Popular'],
                  ['notifyCustomers', 'Notify customers about this product'],
                ] as const).map(([field, label]) => (
                  <label key={field} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={editor[field]} onChange={(event) => setEditor({ ...editor, [field]: event.target.checked })} className="accent-[var(--accent)]" />{label}</label>
                ))}
              </fieldset>

              <div>
                <span className="label">Product photographs</span>
                <div className="mt-2 rounded-xl border border-line bg-[color-mix(in_srgb,var(--bg)_70%,transparent)] p-3">
                  <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-ink"><ImagePlus size={17} /> Select product photographs</label>
                  <input ref={productImageInputRef} type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" multiple disabled={busy} className="field block h-auto w-full cursor-pointer p-2 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--accent)] file:px-3 file:py-2 file:font-semibold file:text-[#071a35]" aria-label="Select product photographs from your device" onClick={() => {
                    if (!editor) return
                    try {
                      const { files: _files, ...draft } = editor
                      sessionStorage.setItem(PRODUCT_DRAFT_KEY, JSON.stringify(draft))
                    } catch {
                      // Keep the picker usable if browser storage is unavailable.
                    }
                  }} onChange={(event) => {
                    const selected = Array.from(event.currentTarget.files || [])
                    if (!selected.length) {
                      setError('Your phone returned no image to the page. Reopen the picker and choose an image file, not a folder or cloud shortcut.')
                      return
                    }
                    setError('')
                    const existing = new Set((editor?.files || []).map((file) => `${file.name}:${file.size}:${file.lastModified}`))
                    const additions = selected.filter((file) => {
                      const key = `${file.name}:${file.size}:${file.lastModified}`
                      if (existing.has(key)) return false
                      existing.add(key)
                      return true
                    })
                    if (additions.length) {
                      const nextPreviews = additions.map((file) => {
                        const url = URL.createObjectURL(file)
                        previewUrlsRef.current.add(url)
                        return { file, url }
                      })
                      setPreviews((current) => [...current, ...nextPreviews])
                      setEditor((current) => {
                        if (!current) return current
                        const nextFiles = [...current.files, ...additions]
                        void saveProductFiles(nextFiles).catch(() => setError('The preview is ready, but this phone could not preserve the selected file. Keep this page open until you save the product.'))
                        return { ...current, files: nextFiles }
                      })
                    }
                  }} />
                  <p className="mt-2 text-xs text-muted">{editor.files.length ? editor.files.length + ' image file(s) attached to this product.' : 'Choose JPEG, PNG or WebP images from your phone. The app will confirm each attached file here.'}</p>
                  {editor.files.length > 0 && <ul className="mt-2 space-y-1 text-xs text-ink">{editor.files.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`} className="truncate">✓ {file.name}</li>)}</ul>}
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {editor.images.map((image) => (
                    <div key={image.id} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-line"><Photo src={image.url} alt="Product photograph" widths={[192]} sizes="20vw" ratio={4 / 5} /><button type="button" className="icon-btn absolute right-1 top-1 !h-8 !w-8 bg-[color-mix(in_srgb,var(--bg)_75%,transparent)]" aria-label="Remove photograph" onClick={() => setEditor({ ...editor, images: editor.images.filter((entry) => entry.id !== image.id) })}><X size={14} /></button></div>
                  ))}
                  {previews.map(({ file, url }, index) => (
                    <div key={`${file.name}-${index}`} className="relative aspect-[4/5] overflow-hidden rounded-xl border border-line"><img src={url} alt={`New photograph preview ${index + 1}`} className="h-full w-full object-cover" onError={() => setError(`The selected file "${file.name}" is not displaying as a supported image. Please choose a JPG, PNG or WebP photo.`)} /><button type="button" className="icon-btn absolute right-1 top-1 !h-8 !w-8 bg-[color-mix(in_srgb,var(--bg)_75%,transparent)]" aria-label={`Remove new photograph ${index + 1}`} onClick={() => {
                      const removed = previews[index]
                      if (removed) {
                        URL.revokeObjectURL(removed.url)
                        previewUrlsRef.current.delete(removed.url)
                      }
                      setPreviews((current) => current.filter((_, fileIndex) => fileIndex !== index))
                      setEditor((current) => {
                        if (!current) return current
                        const nextFiles = current.files.filter((_, fileIndex) => fileIndex !== index)
                        void saveProductFiles(nextFiles).catch(() => setError('Could not update the locally saved image selection.'))
                        return { ...current, files: nextFiles }
                      })
                    }}><X size={14} /></button></div>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted">JPEG, PNG or WebP · maximum 8 MB each. Your product details are saved as a draft while you choose photos. Removed images are detached from this product but retained in storage.</p>
              </div>
              {error && <p role="alert" className="rounded-xl bg-rose-500/10 px-4 py-3 text-sm text-rose-400">{error}</p>}
              <div className="flex justify-end gap-2 border-t border-line pt-4"><button type="button" className="btn btn-glass" onClick={closeEditor} disabled={busy}>Cancel</button><button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}
