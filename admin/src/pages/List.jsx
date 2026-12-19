import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { backendUrl, currency } from '../App'
import { toast } from 'react-toastify'
import { FormField } from '../components/ui'
import { inputClass, inputStyle, primaryBtnStyle, secondaryBtnStyle } from '../components/uiTokens'

/* ── Icons ── */
const TrashIcon = () => (
  <svg className='w-4 h-4' fill='none' stroke='currentColor' strokeWidth={2} viewBox='0 0 24 24'>
    <path strokeLinecap='round' strokeLinejoin='round'
      d='M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16' />
  </svg>
)

const PencilIcon = () => (
  <svg className='w-4 h-4' fill='none' stroke='currentColor' strokeWidth={2} viewBox='0 0 24 24'>
    <path strokeLinecap='round' strokeLinejoin='round'
      d='M15.232 5.232l3.536 3.536M9 13l6.768-6.768a2 2 0 112.828 2.828L11.828 15.83a4 4 0 01-1.414.943L6 18l1.227-4.414A4 4 0 018.17 12.17z' />
  </svg>
)

/* Clothing gets a Gender field. Older products stored the gender in `category` (Women / Men / Kids). */
const isClothingLike = (product) =>
  /\b(clothing|women|men|kids)\b/i.test(product.category || '') ||
  ['Kurtas & Sets', 'Topwear', 'Bottomwear', 'Dresses', 'Tops & Blouses', 'Winterwear'].includes(product.subCategory)
const initialGender = (product) =>
  product.gender || (['Women', 'Men', 'Kids'].includes(product.category) ? product.category : '')

/* ── Skeleton row (shown while loading) ── */
const SkeletonRow = () => (
  <div className='grid grid-cols-[72px_3fr_1.5fr_1fr_72px] items-center gap-4 px-4 py-3 rounded-xl animate-pulse'
    style={{ background: '#f5eedc', border: '1px solid #e8d5a3' }}>
    <div className='w-14 h-14 rounded-lg bg-[#e8d5a3]' />
    <div className='h-3 rounded bg-[#e8d5a3] w-3/4' />
    <div className='h-3 rounded bg-[#e8d5a3] w-1/2' />
    <div className='h-3 rounded bg-[#e8d5a3] w-1/3' />
    <div className='h-3 rounded bg-[#e8d5a3] w-6 mx-auto' />
  </div>
)

/* Column layouts (full class names, so Tailwind can see them) */
const GRID_ADMIN   = 'grid-cols-[56px_1fr_auto_auto] md:grid-cols-[72px_3fr_1.5fr_1.5fr_1fr_96px]'
const GRID_ARTISAN = 'grid-cols-[56px_1fr_auto_auto] md:grid-cols-[72px_3fr_1.5fr_1fr_96px]'

/* ════════════════════════════════════════
   EDIT POPUP
   Changes name, price, description, the craft story (text, region, materials, video)
   and made-to-order. Images and sizes are fixed once a product is created.
   The "Know the Craft" section on the shop page appears as soon as any craft detail is filled in.
════════════════════════════════════════ */
const EditModal = ({ product, role, token, onClose, onSaved }) => {
  const [name,         setName]         = useState(product.name || '')
  const [price,        setPrice]        = useState(String(product.price ?? ''))
  const [description,  setDescription]  = useState(product.description || '')
  const [craftDescription, setCraftDescription] = useState(product.craftDescription || '')
  const [region,       setRegion]       = useState(product.region || '')
  const [materials,    setMaterials]    = useState((product.materials || []).join(', '))
  const [craftVideo,   setCraftVideo]   = useState(product.craftVideo || '')
  const [madeToOrder,  setMadeToOrder]  = useState(!!product.madeToOrder)
  const [leadTimeDays, setLeadTimeDays] = useState(product.leadTimeDays ? String(product.leadTimeDays) : '')
  const [bestSeller,   setBestSeller]   = useState(!!product.bestSeller)
  const [gender,       setGender]       = useState(initialGender(product))
  const [saving,       setSaving]       = useState(false)

  const save = async (e) => {
    e.preventDefault()
    if (madeToOrder && !(Number(leadTimeDays) > 0)) {
      return toast.error('Tell buyers how many days a made-to-order item takes')
    }
    if (craftVideo.trim() && !/^https:\/\//i.test(craftVideo.trim())) {
      return toast.error('Craft video must be a link starting with https://')
    }

    setSaving(true)
    try {
      const payload = {
        id: product._id,
        name,
        price,
        description,
        craftDescription,
        region,
        materials,
        craftVideo: craftVideo.trim(),
        madeToOrder,
        leadTimeDays: madeToOrder ? Number(leadTimeDays) : 0,
      }
      if (isClothingLike(product)) payload.gender = gender
      if (role === 'admin') payload.bestSeller = bestSeller

      const response = await axios.post(backendUrl + '/api/product/update', payload, { headers: { token } })
      if (response.data.success) {
        toast.success(response.data.message)
        onSaved()
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center px-4 py-6 overflow-y-auto'
      style={{ background: 'rgba(44,26,14,0.55)' }}
      role='dialog'
      aria-modal='true'
      aria-label='Edit product'
    >
      <form
        onSubmit={save}
        className='w-full max-w-lg rounded-2xl p-6 flex flex-col gap-4'
        style={{ background: '#ffffff', border: '1px solid #c9a96e' }}
      >
        <p className='text-base font-bold' style={{ color: '#2c1a0e' }}>Edit product</p>

        <FormField label='Product Name' required>
          <input value={name} onChange={e => setName(e.target.value)} className={inputClass} style={inputStyle}
            type='text' minLength={2} maxLength={120} required />
        </FormField>

        <FormField label='Price (₹)' required>
          <input value={price} onChange={e => setPrice(e.target.value)} className={inputClass} style={inputStyle}
            type='number' min={1} max={1000000} required />
        </FormField>

        {isClothingLike(product) && (
          <FormField label='Gender' hint='Used by the Gender filter and New Arrivals on the shop'>
            <select value={gender} onChange={e => setGender(e.target.value)} className={inputClass}
              style={{ ...inputStyle, appearance: 'none' }}>
              <option value=''>Not set</option>
              <option value='Women'>Women</option>
              <option value='Men'>Men</option>
              <option value='Kids'>Kids</option>
              <option value='Unisex'>Unisex</option>
            </select>
          </FormField>
        )}

        <FormField label='Description' required>
          <textarea value={description} onChange={e => setDescription(e.target.value)} className={inputClass}
            style={{ ...inputStyle, resize: 'vertical', minHeight: '90px' }} maxLength={3000} required />
        </FormField>

        <FormField
          label='The Craft Behind This Product'
          hint='Shown in the "Know the Craft" section on the product page: technique, tradition, how long it takes.'
        >
          <textarea value={craftDescription} onChange={e => setCraftDescription(e.target.value)} className={inputClass}
            style={{ ...inputStyle, resize: 'vertical', minHeight: '90px' }} maxLength={3000} />
        </FormField>

        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <FormField label='Region' hint='Where is this craft from?'>
            <input value={region} onChange={e => setRegion(e.target.value)} className={inputClass} style={inputStyle}
              type='text' maxLength={80} placeholder='e.g., Jaipur, Rajasthan' />
          </FormField>
          <FormField label='Materials' hint='Separate with commas'>
            <input value={materials} onChange={e => setMaterials(e.target.value)} className={inputClass} style={inputStyle}
              type='text' placeholder='e.g., clay, cobalt oxide' />
          </FormField>
        </div>

        <FormField label='Craft Video Link' hint='https link, optional'>
          <input value={craftVideo} onChange={e => setCraftVideo(e.target.value)} className={inputClass}
            style={inputStyle} type='url' placeholder='https://…' />
        </FormField>

        <div className='flex items-center gap-4 flex-wrap'>
          <label className='flex items-center gap-2.5 cursor-pointer select-none'>
            <input type='checkbox' checked={madeToOrder} onChange={() => setMadeToOrder(v => !v)}
              className='w-4 h-4 accent-[#8b6914]' />
            <span className='text-sm font-medium' style={{ color: '#2c1a0e' }}>Made to order</span>
          </label>
          {madeToOrder && (
            <FormField label='Days needed' required>
              <input value={leadTimeDays} onChange={e => setLeadTimeDays(e.target.value)} className={inputClass}
                style={{ ...inputStyle, width: '110px' }} type='number' min={1} max={120} />
            </FormField>
          )}
        </div>

        {role === 'admin' && (
          <label className='flex items-center gap-2.5 cursor-pointer select-none'>
            <input type='checkbox' checked={bestSeller} onChange={() => setBestSeller(v => !v)}
              className='w-4 h-4 accent-[#8b6914]' />
            <span className='text-sm font-medium' style={{ color: '#2c1a0e' }}>Mark as Bestseller ⚡</span>
          </label>
        )}

        <div className='flex justify-end gap-3 mt-2'>
          <button type='button' onClick={onClose} className='px-5 py-2.5 rounded-lg text-sm font-semibold'
            style={secondaryBtnStyle}>
            Cancel
          </button>
          <button type='submit' disabled={saving} className='px-6 py-2.5 rounded-lg text-sm font-bold disabled:opacity-60'
            style={primaryBtnStyle}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

/* ════════════════════════════════════════
   PRODUCT LIST
   Admin: every product.   Artisan: only their own.
════════════════════════════════════════ */
const List = ({ token, role = 'admin' }) => {
  const [list,    setList]    = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(null)

  const isAdmin = role === 'admin'
  const grid = isAdmin ? GRID_ADMIN : GRID_ARTISAN

  const fetchList = async () => {
    setLoading(true)
    try {
      const response = await axios.get(backendUrl + '/api/product/mine', { headers: { token } })
      if (response.data.success) {
        setList(response.data.products)
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const removeProduct = async (item) => {
    if (!window.confirm(`Remove "${item.name}"? This cannot be undone.`)) return
    try {
      const response = await axios.post(
        backendUrl + '/api/product/remove',
        { id: item._id },
        { headers: { token } }
      )
      if (response.data.success) {
        toast.success(response.data.message)
        await fetchList()
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    }
  }

  useEffect(() => { fetchList() }, [])

  return (
    <div className='p-6 w-full max-w-5xl'>

      {/* ── Page header ── */}
      <div className='flex items-center justify-between mb-6'>
        <div>
          <h1 className='text-xl font-bold' style={{ color: '#2c1a0e' }}>{isAdmin ? 'All Products' : 'My Products'}</h1>
          <p className='text-xs mt-0.5' style={{ color: '#7a5c3a' }}>
            {loading ? 'Loading…' : `${list.length} product${list.length !== 1 ? 's' : ''} listed`}
          </p>
        </div>
        <button
          onClick={fetchList}
          className='flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95'
          style={secondaryBtnStyle}
          onMouseEnter={e => e.currentTarget.style.background = '#e8d5a3'}
          onMouseLeave={e => e.currentTarget.style.background = '#f5eedc'}
        >
          <svg className='w-3.5 h-3.5' fill='none' stroke='currentColor' viewBox='0 0 24 24'>
            <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={2}
              d='M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15' />
          </svg>
          Refresh
        </button>
      </div>

      {/* ── Table ── */}
      <div className='rounded-2xl overflow-hidden' style={{ border: '1px solid #c9a96e' }}>

        {/* Header row */}
        <div
          className={`hidden md:grid ${grid} items-center gap-4 px-4 py-3`}
          style={{ background: 'linear-gradient(135deg, #5c3d0a, #8b6914)', color: 'white' }}
        >
          <span className='text-xs font-bold tracking-wider uppercase'>Image</span>
          <span className='text-xs font-bold tracking-wider uppercase'>Product Name</span>
          <span className='text-xs font-bold tracking-wider uppercase'>Category</span>
          {isAdmin && <span className='text-xs font-bold tracking-wider uppercase'>Artisan</span>}
          <span className='text-xs font-bold tracking-wider uppercase'>Price</span>
          <span className='text-xs font-bold tracking-wider uppercase text-center'>Actions</span>
        </div>

        {/* Rows */}
        <div className='flex flex-col' style={{ background: '#ffffff' }}>

          {loading && (
            <div className='flex flex-col gap-2 p-3'>
              {[...Array(5)].map((_, i) => <SkeletonRow key={i} />)}
            </div>
          )}

          {!loading && list.length === 0 && (
            <div className='flex flex-col items-center justify-center py-16 gap-3'>
              <svg className='w-12 h-12' fill='none' stroke='#c9a96e' viewBox='0 0 24 24'>
                <path strokeLinecap='round' strokeLinejoin='round' strokeWidth={1.5}
                  d='M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4' />
              </svg>
              <p className='text-sm font-medium' style={{ color: '#7a5c3a' }}>No products listed yet.</p>
              <p className='text-xs' style={{ color: '#9a7d50' }}>
                {isAdmin ? 'Add your first artisan product to get started.' : 'Add your first handcrafted product to get started.'}
              </p>
            </div>
          )}

          {!loading && list.map((item, index) => (
            <div
              key={item._id || index}
              className={`grid ${grid} items-center gap-4 px-4 py-3 transition-colors duration-150`}
              style={{ borderTop: index === 0 ? 'none' : '1px solid #f0e8d5' }}
              onMouseEnter={e => e.currentTarget.style.background = '#fdf8ed'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* Image */}
              <div className='w-14 h-14 rounded-lg overflow-hidden flex-shrink-0'
                style={{ border: '1px solid #e8d5a3' }}>
                <img
                  src={item.images?.[0] || item.image?.[0]}
                  alt={item.name}
                  className='w-full h-full object-cover'
                />
              </div>

              {/* Name + tags */}
              <div className='min-w-0'>
                <p className='text-sm font-medium truncate' style={{ color: '#2c1a0e' }}>{item.name}</p>
                {item.madeToOrder && (
                  <span className='text-[10px] font-semibold' style={{ color: '#9a7520' }}>
                    Made to order · {item.leadTimeDays} days
                  </span>
                )}
              </div>

              {/* Category */}
              <span
                className='hidden md:inline-block text-xs font-medium px-2.5 py-1 rounded-full w-fit'
                style={{ background: '#f5eedc', color: '#7a5c3a', border: '1px solid #e8d5a3' }}
              >
                {item.category}
              </span>

              {/* Artisan (admin view) */}
              {isAdmin && (
                <p className='hidden md:block text-xs truncate' style={{ color: '#7a5c3a' }}>
                  {item.artisan?.name || 'KalaSetu'}
                </p>
              )}

              {/* Price */}
              <p className='text-sm font-semibold' style={{ color: '#2c1a0e' }}>
                {currency}{Number(item.price).toLocaleString('en-IN')}
              </p>

              {/* Actions */}
              <div className='flex justify-center gap-1'>
                <button
                  onClick={() => setEditing(item)}
                  title='Edit product'
                  aria-label={`Edit ${item.name}`}
                  className='p-2 rounded-lg transition-all duration-150 active:scale-95'
                  style={{ color: '#9a7d50', background: 'transparent' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f5eedc'; e.currentTarget.style.color = '#5c3d0a' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9a7d50' }}
                >
                  <PencilIcon />
                </button>
                <button
                  onClick={() => removeProduct(item)}
                  title='Remove product'
                  aria-label={`Remove ${item.name}`}
                  className='p-2 rounded-lg transition-all duration-150 active:scale-95'
                  style={{ color: '#9a7d50', background: 'transparent' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#fff0f0'; e.currentTarget.style.color = '#991b1b' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#9a7d50' }}
                >
                  <TrashIcon />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {editing && (
        <EditModal
          product={editing}
          role={role}
          token={token}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); fetchList() }}
        />
      )}
    </div>
  )
}

export default List
