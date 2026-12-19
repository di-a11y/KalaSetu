/* Shared style tokens and small helpers for the admin / artisan panel.
   (Kept apart from ui.jsx, which only holds React components.) */

export const inputClass =
  'w-full rounded-lg px-4 py-2.5 text-sm outline-none transition-shadow focus:ring-2 focus:ring-[#c4a270]'
export const inputStyle = { background: '#f5eedc', border: '1px solid #c9a96e', color: '#2c1a0e' }

export const primaryBtnStyle = { background: 'linear-gradient(135deg, #5c3d0a, #8b6914)', color: 'white' }
export const secondaryBtnStyle = { background: '#f5eedc', border: '1px solid #c9a96e', color: '#7a5c3a' }

export const formatDate = (value) => {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
