import React, { useState } from 'react'

/* Shared building blocks for the admin / artisan panel */

/* Labelled field. The label wraps the control, so clicking the label focuses it. */
export const FormField = ({ label, required, hint, children }) => (
  <label className='flex flex-col gap-1'>
    <span className='text-xs font-semibold' style={{ color: '#2c1a0e' }}>
      {label}
      {required && <span style={{ color: '#8b0000' }}> *</span>}
    </span>
    {children}
    {hint && <span className='text-[10px]' style={{ color: '#9a7d50' }}>{hint}</span>}
  </label>
)

/* White section card with an optional title */
export const Card = ({ title, children }) => (
  <div className='rounded-2xl p-6' style={{ background: '#ffffff', border: '1px solid #c9a96e' }}>
    {title && (
      <p className='text-sm font-bold mb-4 pb-2' style={{ color: '#2c1a0e', borderBottom: '1px solid #e8d5a3' }}>
        {title}
      </p>
    )}
    {children}
  </div>
)

const ARTISAN_STATUS_STYLES = {
  pending:  { bg: '#fefce8', color: '#854d0e', dot: '#eab308', label: 'Pending review' },
  verified: { bg: '#f0fdf4', color: '#166534', dot: '#22c55e', label: 'Verified' },
  rejected: { bg: '#fef2f2', color: '#991b1b', dot: '#ef4444', label: 'Not approved' },
}

export const ArtisanStatusBadge = ({ status }) => {
  const s = ARTISAN_STATUS_STYLES[status] || ARTISAN_STATUS_STYLES.pending
  return (
    <span
      className='inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full'
      style={{ background: s.bg, color: s.color }}
    >
      <span className='w-1.5 h-1.5 rounded-full' style={{ background: s.dot }} />
      {s.label}
    </span>
  )
}

/* Round profile photo with a FIXED size.
   The size is set with inline styles (not Tailwind classes), so a huge uploaded photo can
   never stretch the page, even if the stylesheet is stale. If the photo is missing or fails
   to load, the first letter of the name is shown instead. */
export const Avatar = ({ src, name, size = 64 }) => {
  const [failedSrc, setFailedSrc] = useState(null)
  const showImage = Boolean(src) && failedSrc !== src

  return (
    <div
      style={{
        width: size, height: size, minWidth: size, minHeight: size, flexShrink: 0,
        borderRadius: '50%', overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: '#e8d5a3', color: '#8b6914', border: '1px solid #c9a96e',
        fontWeight: 700, fontSize: Math.round(size * 0.38),
      }}
    >
      {showImage ? (
        <img
          src={src}
          alt={name || 'Profile photo'}
          onError={() => setFailedSrc(src)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        (name || '?').charAt(0).toUpperCase()
      )}
    </div>
  )
}
