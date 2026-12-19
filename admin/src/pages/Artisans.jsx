import axios from 'axios'
import React, { useEffect, useState } from 'react'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'
import { ArtisanStatusBadge, Avatar } from '../components/ui'
import { inputClass, inputStyle, primaryBtnStyle, secondaryBtnStyle, formatDate } from '../components/uiTokens'

const TABS = [
  ['pending',  'Pending'],
  ['verified', 'Verified'],
  ['rejected', 'Not approved'],
  ['all',      'All'],
]

/* One label + value line inside a card */
const Detail = ({ label, children }) => (
  <p className='text-xs' style={{ color: '#7a5c3a' }}>
    <span className='font-semibold' style={{ color: '#2c1a0e' }}>{label}: </span>
    {children}
  </p>
)

/* ════════════════════════════════════════
   ARTISANS  (admin only)
   Review new artisans, approve or reject them.
════════════════════════════════════════ */
const Artisans = ({ token }) => {
  const [artisans,   setArtisans]   = useState([])
  const [loading,    setLoading]    = useState(true)
  const [tab,        setTab]        = useState('pending')
  const [busyId,     setBusyId]     = useState('')
  const [rejectingId, setRejectingId] = useState('')
  const [reason,     setReason]     = useState('')
  const [expanded,   setExpanded]   = useState({})

  const fetchArtisans = async () => {
    setLoading(true)
    try {
      const response = await axios.get(backendUrl + '/api/artisan/admin/list', { headers: { token } })
      if (response.data.success) {
        setArtisans(response.data.artisans)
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

  useEffect(() => { fetchArtisans() }, [])

  const setStatus = async (artisan, status, why = '') => {
    setBusyId(artisan._id)
    try {
      const response = await axios.post(
        backendUrl + '/api/artisan/admin/status',
        { artisanId: artisan._id, status, reason: why },
        { headers: { token } }
      )
      if (response.data.success) {
        toast.success(response.data.message)
        setArtisans(prev => prev.map(a => (a._id === artisan._id ? response.data.artisan : a)))
        setRejectingId('')
        setReason('')
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      console.log(error)
      toast.error(error.message)
    } finally {
      setBusyId('')
    }
  }

  const confirmReject = (artisan) => {
    if (reason.trim().length < 5) return toast.error('Please write a short reason (at least 5 characters)')
    setStatus(artisan, 'rejected', reason.trim())
  }

  const count = (status) => artisans.filter(a => a.status === status).length
  const visible = tab === 'all' ? artisans : artisans.filter(a => a.status === tab)

  return (
    <div className='p-6 w-full max-w-5xl'>

      {/* ── Header ── */}
      <div className='flex items-center justify-between mb-5'>
        <div>
          <h1 className='text-xl font-bold' style={{ color: '#2c1a0e' }}>Artisans</h1>
          <p className='text-xs mt-0.5' style={{ color: '#7a5c3a' }}>
            {loading ? 'Loading…' : `${artisans.length} registered · ${count('pending')} waiting for review`}
          </p>
        </div>
        <button
          onClick={fetchArtisans}
          className='px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 active:scale-95'
          style={secondaryBtnStyle}
        >
          Refresh
        </button>
      </div>

      {/* ── Tabs ── */}
      <div className='flex gap-2 flex-wrap mb-5'>
        {TABS.map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            aria-pressed={tab === value}
            className='px-4 py-2 rounded-full text-xs font-semibold transition-all duration-150'
            style={tab === value
              ? { background: '#d4b483', border: '1px solid #8b6914', color: '#2c1a0e' }
              : { background: '#f5eedc', border: '1px solid #c9a96e', color: '#7a5c3a' }}
          >
            {label}{value === 'all' ? ` (${artisans.length})` : ` (${count(value)})`}
          </button>
        ))}
      </div>

      {loading && <p className='text-sm' style={{ color: '#7a5c3a' }}>Loading artisans…</p>}

      {!loading && visible.length === 0 && (
        <div
          className='flex flex-col items-center justify-center py-16 rounded-2xl gap-2'
          style={{ background: '#ffffff', border: '1px solid #c9a96e' }}
        >
          <p className='text-sm font-medium' style={{ color: '#7a5c3a' }}>Nothing here.</p>
          <p className='text-xs' style={{ color: '#9a7d50' }}>
            {tab === 'pending' ? 'No artisans are waiting for review.' : 'No artisans in this group yet.'}
          </p>
        </div>
      )}

      {/* ── Artisan cards ── */}
      <div className='flex flex-col gap-4'>
        {!loading && visible.map((artisan) => {
          const busy = busyId === artisan._id
          const rejecting = rejectingId === artisan._id
          const longStory = (artisan.story || '').length > 180
          const open = expanded[artisan._id]

          return (
            <div
              key={artisan._id}
              className='rounded-2xl overflow-hidden'
              style={{ background: '#ffffff', border: '1px solid #c9a96e' }}
            >
              {/* Photo + details */}
              <div style={{ display: 'flex', gap: 16, padding: '16px 20px', alignItems: 'flex-start' }}>

                <Avatar src={artisan.photo} name={artisan.name} size={64} />

                <div className='flex-1 min-w-0 flex flex-col gap-1.5' style={{ flex: 1, minWidth: 0 }}>
                  <div className='flex items-center gap-3 flex-wrap'>
                    <p className='text-sm font-bold' style={{ color: '#2c1a0e' }}>{artisan.name}</p>
                    <ArtisanStatusBadge status={artisan.status} />
                  </div>
                  <p className='text-xs' style={{ color: '#7a5c3a' }}>
                    {artisan.craft} · {[artisan.village, artisan.state].filter(Boolean).join(', ')}
                  </p>

                  <div className='grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1'>
                    <Detail label='Email'>{artisan.email}</Detail>
                    <Detail label='Phone'>{artisan.phone || '—'}</Detail>
                    <Detail label='UPI'>{artisan.upiId || '—'}</Detail>
                    <Detail label='Languages'>{artisan.languages?.length ? artisan.languages.join(', ') : '—'}</Detail>
                    <Detail label='Registered'>{formatDate(artisan.memberSince)}</Detail>
                  </div>

                  {artisan.story && (
                    <div className='mt-1'>
                      <p className={`text-xs leading-relaxed ${open ? '' : 'line-clamp-3'}`} style={{ color: '#7a5c3a' }}>
                        {artisan.story}
                      </p>
                      {longStory && (
                        <button
                          onClick={() => setExpanded(prev => ({ ...prev, [artisan._id]: !open }))}
                          className='text-[11px] font-semibold underline mt-0.5'
                          style={{ color: '#8b6914' }}
                        >
                          {open ? 'Show less' : 'Read more'}
                        </button>
                      )}
                    </div>
                  )}

                  {artisan.status === 'rejected' && artisan.rejectionReason && (
                    <p className='text-xs mt-1 rounded-lg px-3 py-2' style={{ background: '#fef2f2', color: '#991b1b' }}>
                      Reason given: {artisan.rejectionReason}
                    </p>
                  )}
                </div>
              </div>

              {/* Action bar: always sits under the details */}
              {!rejecting && (
                <div
                  style={{
                    display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap',
                    padding: '12px 20px', background: '#fdf8ed', borderTop: '1px solid #e8d5a3',
                  }}
                >
                  {artisan.status !== 'rejected' && (
                    <button
                      onClick={() => { setRejectingId(artisan._id); setReason('') }}
                      disabled={busy}
                      className='px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-60 active:scale-95'
                      style={{ background: '#fff0f0', border: '1px solid #fecaca', color: '#991b1b' }}
                    >
                      {artisan.status === 'verified' ? 'Revoke access' : 'Reject'}
                    </button>
                  )}
                  {artisan.status !== 'verified' && (
                    <button
                      onClick={() => setStatus(artisan, 'verified')}
                      disabled={busy}
                      className='px-5 py-2 rounded-lg text-xs font-bold disabled:opacity-60 active:scale-95'
                      style={primaryBtnStyle}
                    >
                      {artisan.status === 'rejected' ? 'Re-verify' : 'Verify'}
                    </button>
                  )}
                </div>
              )}

              {/* Reject reason box */}
              {rejecting && (
                <div className='px-5 pb-4 flex flex-col gap-2' style={{ borderTop: '1px solid #f0e8d5' }}>
                  <label className='text-xs font-semibold mt-3' style={{ color: '#2c1a0e' }} htmlFor={`reason-${artisan._id}`}>
                    Reason (the artisan will see this)
                  </label>
                  <textarea
                    id={`reason-${artisan._id}`}
                    value={reason}
                    onChange={e => setReason(e.target.value)}
                    className={inputClass}
                    style={{ ...inputStyle, resize: 'vertical', minHeight: '70px' }}
                    placeholder='e.g., We could not verify your craft. Please contact support.'
                    maxLength={300}
                  />
                  <div className='flex gap-2 justify-end'>
                    <button
                      onClick={() => { setRejectingId(''); setReason('') }}
                      className='px-4 py-2 rounded-lg text-xs font-semibold'
                      style={secondaryBtnStyle}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => confirmReject(artisan)}
                      disabled={busy}
                      className='px-4 py-2 rounded-lg text-xs font-bold text-white disabled:opacity-60'
                      style={{ background: '#991b1b' }}
                    >
                      {artisan.status === 'verified' ? 'Confirm revoke' : 'Confirm reject'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default Artisans
