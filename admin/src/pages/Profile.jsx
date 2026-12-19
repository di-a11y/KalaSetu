import axios from 'axios'
import React, { useState } from 'react'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'
import { FormField, Card, ArtisanStatusBadge, Avatar } from '../components/ui'
import { inputClass, inputStyle, primaryBtnStyle, secondaryBtnStyle, formatDate, MAX_IMAGE_BYTES } from '../components/uiTokens'

/* Banner that tells the artisan where their profile stands */
const StatusBanner = ({ artisan, onCheck, checking }) => {
  const styles = {
    pending:  { bg: '#fefce8', border: '#fde68a', color: '#854d0e', text: 'Your profile is waiting for review by the KalaSetu team. You will be able to publish products once it is approved.' },
    verified: { bg: '#f0fdf4', border: '#bbf7d0', color: '#166534', text: `Your profile is verified${artisan.verifiedAt ? ` (since ${formatDate(artisan.verifiedAt)})` : ''}. Your products are visible to customers.` },
    rejected: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', text: `Your profile was not approved.${artisan.rejectionReason ? ` Reason: ${artisan.rejectionReason}` : ''}` },
  }
  const s = styles[artisan.status] || styles.pending

  return (
    <div
      className='rounded-2xl px-5 py-4 flex items-center justify-between gap-4 flex-wrap'
      style={{ background: s.bg, border: `1px solid ${s.border}`, color: s.color }}
    >
      <div className='flex flex-col gap-1.5 max-w-xl'>
        <ArtisanStatusBadge status={artisan.status} />
        <p className='text-xs leading-relaxed'>{s.text}</p>
      </div>
      {artisan.status === 'pending' && (
        <button
          onClick={onCheck}
          disabled={checking}
          className='px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-60 active:scale-95'
          style={secondaryBtnStyle}
        >
          {checking ? 'Checking…' : 'Check status'}
        </button>
      )}
    </div>
  )
}

/* The editable form. It is mounted only once the profile has loaded,
   so the fields can start with the saved values. */
const ProfileForm = ({ token, artisan, setArtisan }) => {
  const [name,      setName]      = useState(artisan.name || '')
  const [craft,     setCraft]     = useState(artisan.craft || '')
  const [state,     setState]     = useState(artisan.state || '')
  const [village,   setVillage]   = useState(artisan.village || '')
  const [phone,     setPhone]     = useState(artisan.phone || '')
  const [languages, setLanguages] = useState((artisan.languages || []).join(', '))
  const [story,     setStory]     = useState(artisan.story || '')
  const [upiId,     setUpiId]     = useState(artisan.upiId || '')
  const [photo,     setPhoto]     = useState(null)
  const [saving,    setSaving]    = useState(false)

  const onPhotoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error('Photo is too large (max 5 MB)')
      e.target.value = ''
      return
    }
    setPhoto(file)
  }

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const formData = new FormData()
      formData.append('name', name)
      formData.append('craft', craft)
      formData.append('state', state)
      formData.append('village', village)
      formData.append('phone', phone)
      formData.append('languages', languages)
      formData.append('story', story)
      formData.append('upiId', upiId)
      if (photo) formData.append('photo', photo)

      const response = await axios.post(backendUrl + '/api/artisan/me/update', formData, { headers: { token } })
      if (response.data.success) {
        toast.success(response.data.message)
        setArtisan(response.data.artisan)
        setPhoto(null)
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

  const photoSrc = photo ? URL.createObjectURL(photo) : artisan.photo

  return (
    <form onSubmit={save} className='flex flex-col gap-5'>

      <Card title='Profile Photo'>
        <div className='flex items-center gap-4 flex-wrap'>
          <Avatar src={photoSrc} name={name} size={80} />
          <FormField label='Change photo' hint='JPG, PNG or WEBP, up to 5 MB'>
            <input type='file' accept='image/jpeg,image/png,image/webp' onChange={onPhotoChange}
              className='text-xs' style={{ color: '#7a5c3a' }} />
          </FormField>
        </div>
      </Card>

      <Card title='About You'>
        <div className='flex flex-col gap-4'>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
            <FormField label='Full Name' required>
              <input value={name} onChange={e => setName(e.target.value)} className={inputClass} style={inputStyle}
                type='text' minLength={2} maxLength={80} required />
            </FormField>
            <FormField label='Your Craft' required>
              <input value={craft} onChange={e => setCraft(e.target.value)} className={inputClass} style={inputStyle}
                type='text' minLength={2} maxLength={60} required />
            </FormField>
            <FormField label='State' required>
              <input value={state} onChange={e => setState(e.target.value)} className={inputClass} style={inputStyle}
                type='text' minLength={2} maxLength={60} required />
            </FormField>
            <FormField label='Village / Town'>
              <input value={village} onChange={e => setVillage(e.target.value)} className={inputClass} style={inputStyle}
                type='text' maxLength={80} />
            </FormField>
          </div>

          <FormField label='Languages You Speak' hint='Separate with commas'>
            <input value={languages} onChange={e => setLanguages(e.target.value)} className={inputClass} style={inputStyle}
              type='text' placeholder='Hindi, Marwari' />
          </FormField>

          <FormField label='Your Story' hint='Buyers read this next to every product you list.'>
            <textarea value={story} onChange={e => setStory(e.target.value)} className={inputClass}
              style={{ ...inputStyle, resize: 'vertical', minHeight: '120px' }} maxLength={2000} />
          </FormField>
        </div>
      </Card>

      <Card title='Contact & Payouts'>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
          <FormField label='Email' hint='Your login. It cannot be changed here.'>
            <input value={artisan.email || ''} readOnly className={inputClass}
              style={{ ...inputStyle, opacity: 0.7 }} type='email' />
          </FormField>
          <FormField label='Mobile Number'>
            <input value={phone} onChange={e => setPhone(e.target.value)} className={inputClass} style={inputStyle}
              type='tel' placeholder='10-digit number' />
          </FormField>
          <FormField label='UPI ID' hint='Used to pay you. Only the KalaSetu team can see it.'>
            <input value={upiId} onChange={e => setUpiId(e.target.value)} className={inputClass} style={inputStyle}
              type='text' placeholder='name@bank' />
          </FormField>
        </div>
      </Card>

      <div className='flex justify-end'>
        <button
          type='submit'
          disabled={saving}
          className='px-8 py-3 rounded-xl text-sm font-bold transition-all duration-200 active:scale-[.98] disabled:opacity-60'
          style={primaryBtnStyle}
        >
          {saving ? 'Saving…' : 'Save Profile'}
        </button>
      </div>
    </form>
  )
}

/* ════════════════════════════════════════
   MY PROFILE  (artisans)
════════════════════════════════════════ */
const Profile = ({ token, artisan, setArtisan, refreshArtisan }) => {
  const [checking, setChecking] = useState(false)

  const checkStatus = async () => {
    setChecking(true)
    await refreshArtisan()
    setChecking(false)
  }

  return (
    <div className='p-6 max-w-3xl w-full'>
      <div className='mb-6'>
        <h1 className='text-xl font-bold' style={{ color: '#2c1a0e' }}>My Profile</h1>
        <p className='text-xs mt-0.5' style={{ color: '#7a5c3a' }}>
          This is how customers get to know you
        </p>
      </div>

      {!artisan ? (
        <p className='text-sm' style={{ color: '#7a5c3a' }}>Loading your profile…</p>
      ) : (
        <div className='flex flex-col gap-5'>
          <StatusBanner artisan={artisan} onCheck={checkStatus} checking={checking} />
          <ProfileForm key={artisan._id} token={token} artisan={artisan} setArtisan={setArtisan} />
        </div>
      )}
    </div>
  )
}

export default Profile
