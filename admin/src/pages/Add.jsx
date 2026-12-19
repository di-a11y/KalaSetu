import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'
import { FormField, Card } from '../components/ui'
import { inputClass, inputStyle, primaryBtnStyle, MAX_IMAGE_BYTES } from '../components/uiTokens'

/* Sub-categories that belong to each category (so a vase can't end up under "Kurtas & Sets") */
const HANDICRAFT_TYPES = ['Pottery', 'Paintings', 'Woodwork', 'Metalwork', 'Weaving', 'Sculpture']
const SUB_CATEGORIES = {
  Clothing:    ['Kurtas & Sets', 'Topwear', 'Bottomwear', 'Dresses', 'Tops & Blouses', 'Winterwear'],
  Handicrafts: HANDICRAFT_TYPES,
  Accessories: ['Jewellery', 'Bags', 'Footwear'],
  Endangered:  HANDICRAFT_TYPES,
}
const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL']

/* ── Single image upload box ── */
const ImageUpload = ({ id, image, setImage }) => {
  const onChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('Image is too large (max 5 MB each)')
      e.target.value = ''
      return
    }
    setImage(file)
  }

  return (
    <label htmlFor={id} className='cursor-pointer'>
      <div
        className='w-24 h-24 rounded-xl flex flex-col items-center justify-center overflow-hidden transition-all duration-200 hover:shadow-md'
        style={{
          background: image ? 'transparent' : '#f5eedc',
          border: `2px dashed ${image ? '#8b6914' : '#c9a96e'}`,
        }}
      >
        {image ? (
          <img src={URL.createObjectURL(image)} alt='preview' className='w-full h-full object-cover' />
        ) : (
          <>
            <svg className='w-7 h-7 mb-1' fill='none' stroke='#c9a96e' strokeWidth={1.5} viewBox='0 0 24 24'>
              <path strokeLinecap='round' strokeLinejoin='round'
                d='M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' />
            </svg>
            <span className='text-[10px] font-semibold' style={{ color: '#9a7d50' }}>Upload</span>
          </>
        )}
      </div>
      <input onChange={onChange} type='file' id={id} hidden accept='image/jpeg,image/png,image/webp' />
    </label>
  )
}

/* ════════════════════════════════════════
   ADD PRODUCT PAGE   (admin and verified artisans)
════════════════════════════════════════ */
const Add = ({ token, role = 'admin', artisan }) => {
  const [image1, setImage1] = useState(false)
  const [image2, setImage2] = useState(false)
  const [image3, setImage3] = useState(false)
  const [image4, setImage4] = useState(false)

  const [name,        setName]        = useState('')
  const [description, setDescription] = useState('')
  const [price,       setPrice]       = useState('')
  const [category,    setCategory]    = useState('Clothing')
  const [subCategory, setSubCategory] = useState('Kurtas & Sets')
  const [bestSeller,  setBestSeller]  = useState(false)
  const [gender,      setGender]      = useState('Women')   // clothing only
  const [sizes,       setSizes]       = useState([])

  // Story-first / craft details
  const [craftDescription, setCraftDescription] = useState('')
  const [craftVideo,       setCraftVideo]       = useState('')
  const [region,           setRegion]           = useState('')
  const [materials,        setMaterials]        = useState('')
  const [madeToOrder,      setMadeToOrder]      = useState(false)
  const [leadTimeDays,     setLeadTimeDays]     = useState('')

  // Admin only: list the product on behalf of a verified artisan
  const [artisanId,   setArtisanId]   = useState('')
  const [artisanList, setArtisanList] = useState([])

  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (role !== 'admin') return
    const loadArtisans = async () => {
      try {
        const response = await axios.get(backendUrl + '/api/artisan/admin/list?status=verified', { headers: { token } })
        if (response.data.success) setArtisanList(response.data.artisans)
      } catch (error) {
        console.log(error)
      }
    }
    loadArtisans()
  }, [role, token])

  const isClothing = category === 'Clothing'

  const changeCategory = (value) => {
    setCategory(value)
    setSubCategory(SUB_CATEGORIES[value][0])
    setSizes([])
  }

  const toggleSize = (size) =>
    setSizes(prev => prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size])

  const resetForm = () => {
    setName(''); setDescription(''); setPrice('')
    setCategory('Clothing'); setSubCategory('Kurtas & Sets')
    setBestSeller(false); setSizes([]); setGender('Women')
    setCraftDescription(''); setCraftVideo(''); setRegion(''); setMaterials('')
    setMadeToOrder(false); setLeadTimeDays(''); setArtisanId('')
    setImage1(false); setImage2(false); setImage3(false); setImage4(false)
  }

  const onSubmitHandler = async (e) => {
    e.preventDefault()

    const images = [image1, image2, image3, image4]
    if (!images.some(Boolean)) return toast.error('Add at least one product image')
    if (madeToOrder && !(Number(leadTimeDays) > 0)) {
      return toast.error('Tell buyers how many days a made-to-order item takes')
    }
    if (craftVideo.trim() && !/^https:\/\//i.test(craftVideo.trim())) {
      return toast.error('Craft video must be a link starting with https://')
    }

    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('name',        name)
      formData.append('description', description)
      formData.append('price',       price)
      formData.append('category',    category)
      formData.append('subCategory', subCategory)
      // Lets shoppers find clothing with the Gender filter and New Arrivals
      if (isClothing) formData.append('gender', gender)
      // Items with no sizes (pottery, paintings…) are saved as "One Size"
      // so customers can still add them to the cart.
      formData.append('sizes', JSON.stringify(isClothing && sizes.length > 0 ? sizes : ['One Size']))

      if (craftDescription.trim()) formData.append('craftDescription', craftDescription)
      if (craftVideo.trim())       formData.append('craftVideo',       craftVideo.trim())
      if (region.trim())           formData.append('region',           region)
      if (materials.trim())        formData.append('materials',        materials)
      formData.append('madeToOrder', madeToOrder)
      if (madeToOrder) formData.append('leadTimeDays', leadTimeDays)

      if (role === 'admin') {
        // The backend ignores this key for artisans (only admin can set it)
        formData.append('bestSeller', bestSeller)
        if (artisanId) formData.append('artisanId', artisanId)
      }

      images.forEach((image, i) => image && formData.append(`image${i + 1}`, image))

      const response = await axios.post(backendUrl + '/api/product/add', formData, {
        headers: { token },
      })

      if (response.data.success) {
        toast.success(response.data.message)
        resetForm()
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

  /* ── Artisans must be verified before they can publish ── */
  if (role === 'artisan' && !artisan) {
    return <div className='p-6 text-sm' style={{ color: '#7a5c3a' }}>Loading your profile…</div>
  }

  if (role === 'artisan' && artisan.status !== 'verified') {
    return (
      <div className='p-6 max-w-3xl w-full'>
        <Card title='Almost there'>
          <p className='text-sm leading-relaxed' style={{ color: '#7a5c3a' }}>
            You can add products once the KalaSetu team has verified your profile. This usually
            takes a short while. Until then, make sure your profile is complete, because buyers
            will see your story next to every product you list.
          </p>
        </Card>
      </div>
    )
  }

  return (
    <div className='p-6 max-w-3xl w-full'>

      {/* Page heading */}
      <div className='mb-6'>
        <h1 className='text-xl font-bold' style={{ color: '#2c1a0e' }}>Add New Product</h1>
        <p className='text-xs mt-0.5' style={{ color: '#7a5c3a' }}>
          {role === 'artisan' ? 'List a new handcrafted product in your name' : 'List a new artisan product on KalaSetu'}
        </p>
      </div>

      <form onSubmit={onSubmitHandler} className='flex flex-col gap-5'>

        {/* ── Admin: choose the artisan ── */}
        {role === 'admin' && (
          <Card title='Listed By'>
            <FormField label='Artisan' hint='Leave as "KalaSetu" for products that are not tied to an artisan'>
              <select
                value={artisanId}
                onChange={e => setArtisanId(e.target.value)}
                className={inputClass}
                style={{ ...inputStyle, appearance: 'none' }}
              >
                <option value=''>KalaSetu (no artisan)</option>
                {artisanList.map(a => (
                  <option key={a._id} value={a._id}>{a.name} — {a.craft}</option>
                ))}
              </select>
            </FormField>
          </Card>
        )}

        {/* ── 1. Images ── */}
        <Card title='Product Images'>
          <div className='flex gap-3 flex-wrap'>
            <ImageUpload id='image1' image={image1} setImage={setImage1} />
            <ImageUpload id='image2' image={image2} setImage={setImage2} />
            <ImageUpload id='image3' image={image3} setImage={setImage3} />
            <ImageUpload id='image4' image={image4} setImage={setImage4} />
          </div>
          <p className='text-[10px] mt-3' style={{ color: '#9a7d50' }}>
            Upload 1 to 4 images (JPG, PNG or WEBP, up to 5 MB each). The first image becomes the cover photo.
          </p>
        </Card>

        {/* ── 2. Core details ── */}
        <Card title='Product Details'>
          <div className='flex flex-col gap-4'>
            <FormField label='Product Name' required>
              <input
                onChange={e => setName(e.target.value)}
                value={name}
                className={inputClass}
                style={inputStyle}
                type='text'
                placeholder='e.g., Blue Pottery Vase'
                minLength={2}
                maxLength={120}
                required
              />
            </FormField>

            <FormField label='Product Description' required>
              <textarea
                onChange={e => setDescription(e.target.value)}
                value={description}
                className={inputClass}
                style={{ ...inputStyle, resize: 'vertical', minHeight: '100px' }}
                placeholder='Describe the product: size, colours, how it can be used…'
                maxLength={3000}
                required
              />
            </FormField>
          </div>
        </Card>

        {/* ── 3. Category + Price ── */}
        <Card title='Category & Pricing'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>

            <FormField label='Category' required>
              <select
                onChange={e => changeCategory(e.target.value)}
                value={category}
                className={inputClass}
                style={{ ...inputStyle, appearance: 'none' }}
              >
                <option value='Clothing'>Clothing</option>
                <option value='Handicrafts'>Handicrafts</option>
                <option value='Accessories'>Accessories</option>
                <option value='Endangered'>Endangered Crafts</option>
              </select>
            </FormField>

            <FormField label='Sub Category' required>
              <select
                onChange={e => setSubCategory(e.target.value)}
                value={subCategory}
                className={inputClass}
                style={{ ...inputStyle, appearance: 'none' }}
              >
                {SUB_CATEGORIES[category].map(sub => (
                  <option key={sub} value={sub}>{sub}</option>
                ))}
              </select>
            </FormField>

            {isClothing && (
              <FormField label='Gender' required>
                <select
                  onChange={e => setGender(e.target.value)}
                  value={gender}
                  className={inputClass}
                  style={{ ...inputStyle, appearance: 'none' }}
                >
                  <option value='Women'>Women</option>
                  <option value='Men'>Men</option>
                  <option value='Kids'>Kids</option>
                  <option value='Unisex'>Unisex</option>
                </select>
              </FormField>
            )}

            <FormField label='Price (₹)' required>
              <input
                onChange={e => setPrice(e.target.value)}
                value={price}
                className={inputClass}
                style={inputStyle}
                type='number'
                placeholder='e.g., 2500'
                min={1}
                max={1000000}
                required
              />
            </FormField>
          </div>
        </Card>

        {/* ── 4. Sizes ── */}
        <Card title='Available Sizes'>
          {isClothing ? (
            <>
              <div className='flex gap-2 flex-wrap'>
                {CLOTHING_SIZES.map(size => (
                  <button
                    key={size}
                    type='button'
                    onClick={() => toggleSize(size)}
                    aria-pressed={sizes.includes(size)}
                    className='px-5 py-2 rounded-lg text-sm font-semibold transition-all duration-150 active:scale-95'
                    style={{
                      background:  sizes.includes(size) ? '#d4b483' : '#f5eedc',
                      border:      `1.5px solid ${sizes.includes(size) ? '#8b6914' : '#c9a96e'}`,
                      color:       sizes.includes(size) ? '#2c1a0e' : '#7a5c3a',
                    }}
                  >
                    {size}
                  </button>
                ))}
              </div>
              <p className='text-[10px] mt-3' style={{ color: '#9a7d50' }}>
                Leave unselected for a free-size garment. It will be listed as “One Size”.
              </p>
            </>
          ) : (
            <p className='text-sm' style={{ color: '#7a5c3a' }}>
              This item is listed as <strong>One Size</strong>. Sizes only apply to clothing.
            </p>
          )}
        </Card>

        {/* ── 5. Story & craft ── */}
        <Card title='Story & Craft'>
          <div className='flex flex-col gap-4'>
            <FormField
              label='The Craft Behind This Product'
              hint='Shown in the “Know the Craft” section. Describe the technique, the tradition and how long it takes.'
            >
              <textarea
                onChange={e => setCraftDescription(e.target.value)}
                value={craftDescription}
                className={inputClass}
                style={{ ...inputStyle, resize: 'vertical', minHeight: '100px' }}
                maxLength={3000}
                placeholder='e.g., Each vase is hand-shaped, painted with cobalt oxide and fired twice…'
              />
            </FormField>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
              <FormField label='Region' hint='Where is this craft from?'>
                <input
                  onChange={e => setRegion(e.target.value)}
                  value={region}
                  className={inputClass}
                  style={inputStyle}
                  type='text'
                  maxLength={80}
                  placeholder='e.g., Jaipur, Rajasthan'
                />
              </FormField>

              <FormField label='Materials' hint='Separate with commas'>
                <input
                  onChange={e => setMaterials(e.target.value)}
                  value={materials}
                  className={inputClass}
                  style={inputStyle}
                  type='text'
                  placeholder='e.g., clay, cobalt oxide'
                />
              </FormField>
            </div>

            <FormField label='Craft Video Link' hint='A YouTube (or other https) link that shows how it is made. Optional.'>
              <input
                onChange={e => setCraftVideo(e.target.value)}
                value={craftVideo}
                className={inputClass}
                style={inputStyle}
                type='url'
                placeholder='https://www.youtube.com/watch?v=…'
              />
            </FormField>

            <div className='flex items-center gap-4 flex-wrap'>
              <label className='flex items-center gap-2.5 cursor-pointer select-none'>
                <input
                  onChange={() => setMadeToOrder(prev => !prev)}
                  checked={madeToOrder}
                  type='checkbox'
                  className='w-4 h-4 accent-[#8b6914] cursor-pointer'
                />
                <span className='text-sm font-medium' style={{ color: '#2c1a0e' }}>
                  Made to order
                </span>
              </label>

              {madeToOrder && (
                <FormField label='Days needed to make it' required>
                  <input
                    onChange={e => setLeadTimeDays(e.target.value)}
                    value={leadTimeDays}
                    className={inputClass}
                    style={{ ...inputStyle, width: '120px' }}
                    type='number'
                    min={1}
                    max={120}
                    placeholder='e.g., 14'
                  />
                </FormField>
              )}
            </div>
          </div>
        </Card>

        {/* ── 6. Bestseller (admin only) + Submit ── */}
        <div className='flex items-center justify-between flex-wrap gap-4'>
          {role === 'admin' ? (
            <label className='flex items-center gap-2.5 cursor-pointer select-none'>
              <input
                onChange={() => setBestSeller(prev => !prev)}
                checked={bestSeller}
                type='checkbox'
                id='bestseller'
                className='w-4 h-4 accent-[#8b6914] cursor-pointer'
              />
              <span className='text-sm font-medium' style={{ color: '#2c1a0e' }}>
                Mark as Bestseller ⚡
              </span>
            </label>
          ) : <span />}

          <button
            type='submit'
            disabled={loading}
            className='px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[.98] disabled:opacity-60'
            style={primaryBtnStyle}
          >
            {loading ? 'Adding…' : '+ Add Product'}
          </button>
        </div>

      </form>
    </div>
  )
}

export default Add
