import axios from 'axios'
import React, { useState } from 'react'
import { backendUrl } from '../App'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { FormField } from './ui'
import { inputClass, inputStyle, primaryBtnStyle, MAX_IMAGE_BYTES } from './uiTokens'

/* Password box with Show / Hide */
const PasswordInput = ({ value, onChange, placeholder, label = 'Password' }) => {
  const [show, setShow] = useState(false)
  return (
    <FormField label={label} required>
      <div className='relative'>
        <input
          onChange={onChange}
          value={value}
          className={inputClass + ' pr-16'}
          style={inputStyle}
          type={show ? 'text' : 'password'}
          placeholder={placeholder}
          required
        />
        <button
          type='button'
          onClick={() => setShow(s => !s)}
          className='absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold hover:opacity-70 transition-opacity'
          style={{ color: '#7a5c3a' }}
        >
          {show ? 'Hide' : 'Show'}
        </button>
      </div>
    </FormField>
  )
}

const EMPTY_REGISTER = {
  name: '', email: '', password: '', confirm: '',
  phone: '', craft: '', state: '', village: '', languages: '', story: '', upiId: '',
}

const Login = ({ onLogin }) => {
  // who is signing in: 'admin' | 'artisan'   (artisans can also register)
  const [who,  setWho]  = useState('admin')
  const [mode, setMode] = useState('login')   // 'login' | 'register' (artisan only)

  const [email,    setEmail]    = useState('')
  const [password, setPassword] = useState('')
  const [reg,      setReg]      = useState(EMPTY_REGISTER)
  const [photo,    setPhoto]    = useState(null)
  const [loading,  setLoading]  = useState(false)

  const setField = (key) => (e) => setReg(prev => ({ ...prev, [key]: e.target.value }))

  const chooseWho = (value) => {
    setWho(value)
    setMode('login')
  }

  /* ── Admin or artisan sign in ── */
  const onLoginSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (who === 'admin') {
        const response = await axios.post(backendUrl + '/api/user/admin', { email, password })
        if (response.data.success) {
          onLogin({ token: response.data.token, role: 'admin' })
        } else {
          toast.error(response.data.message)
        }
      } else {
        const response = await axios.post(backendUrl + '/api/artisan/login', { email, password })
        if (response.data.success) {
          onLogin({ token: response.data.token, role: 'artisan', artisan: response.data.artisan })
        } else {
          toast.error(response.data.message)
        }
      }
    } catch (error) {
      console.error('Login error:', error)
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  /* ── Artisan registration ── */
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

  const onRegisterSubmit = async (e) => {
    e.preventDefault()
    if (reg.password.length < 8) return toast.error('Password must be at least 8 characters')
    if (reg.password !== reg.confirm) return toast.error('Passwords do not match')

    setLoading(true)
    try {
      const formData = new FormData()
      const fields = { ...reg }
      delete fields.confirm
      Object.entries(fields).forEach(([key, value]) => {
        if (String(value).trim() !== '') formData.append(key, value)
      })
      if (photo) formData.append('photo', photo)

      const response = await axios.post(backendUrl + '/api/artisan/register', formData)
      if (response.data.success) {
        toast.success(response.data.message)
        onLogin({ token: response.data.token, role: 'artisan', artisan: response.data.artisan })
      } else {
        toast.error(response.data.message)
      }
    } catch (error) {
      console.error('Register error:', error)
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  const registering = who === 'artisan' && mode === 'register'

  return (
    <div
      className='min-h-screen flex flex-col items-center justify-center px-4 py-10'
      style={{ background: '#fdf8ed' }}
    >
      {/* ── Brand header ── */}
      <div className='text-center mb-8'>
        <div className='flex items-baseline justify-center gap-2 mb-1'>
          <span className='font-bold text-4xl' style={{ fontFamily: 'Georgia, serif', color: '#2c1a0e' }}>
            कला
          </span>
          <span className='font-bold text-2xl tracking-[0.2em]' style={{ color: '#8b6914' }}>
            SETU
          </span>
        </div>
        <p className='text-sm italic mb-4' style={{ fontFamily: 'Georgia, serif', color: '#7a5c3a' }}>
          Bridging artisans to the world
        </p>
        <span
          className='text-xs font-bold tracking-widest uppercase px-4 py-1.5 rounded-full'
          style={{ background: '#d4b483', color: '#2c1a0e', border: '1px solid #c9a96e' }}
        >
          {who === 'admin' ? '🔐 Admin Portal' : '🎨 Artisan Studio'}
        </span>
      </div>

      {/* ── Card ── */}
      <div
        className={`w-full ${registering ? 'max-w-lg' : 'max-w-sm'} rounded-2xl px-8 py-8 shadow-xl`}
        style={{ background: '#ffffff', border: '1px solid #c9a96e' }}
      >
        {/* Admin / Artisan switch */}
        <div className='grid grid-cols-2 gap-1 p-1 rounded-xl mb-6' style={{ background: '#f5eedc' }}>
          {[['admin', 'Admin'], ['artisan', 'Artisan']].map(([value, label]) => (
            <button
              key={value}
              type='button'
              onClick={() => chooseWho(value)}
              aria-pressed={who === value}
              className='py-2 rounded-lg text-xs font-bold transition-all duration-150'
              style={who === value
                ? { background: '#ffffff', color: '#2c1a0e', boxShadow: '0 1px 3px rgba(0,0,0,.15)' }
                : { background: 'transparent', color: '#7a5c3a' }}
            >
              {label}
            </button>
          ))}
        </div>

        {!registering && (
          <>
            <h2 className='text-lg font-bold mb-0.5' style={{ color: '#2c1a0e' }}>Welcome back</h2>
            <p className='text-xs mb-6' style={{ color: '#7a5c3a' }}>
              {who === 'admin' ? 'Sign in to manage KalaSetu' : 'Sign in to your artisan studio'}
            </p>

            <form onSubmit={onLoginSubmit} className='flex flex-col gap-4'>
              <FormField label='Email Address' required>
                <input
                  onChange={e => setEmail(e.target.value)}
                  value={email}
                  className={inputClass}
                  style={inputStyle}
                  type='email'
                  placeholder={who === 'admin' ? 'admin@kalasetu.com' : 'you@example.com'}
                  required
                />
              </FormField>

              <PasswordInput
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder='Enter your password'
              />

              <button
                type='submit'
                disabled={loading}
                className='w-full py-3 rounded-lg text-sm font-bold transition-all duration-200 mt-2 active:scale-[.98] disabled:opacity-60'
                style={primaryBtnStyle}
              >
                {loading ? 'Signing in…' : 'Sign In'}
              </button>
            </form>

            {who === 'artisan' ? (
              <p className='mt-5 text-xs text-center' style={{ color: '#7a5c3a' }}>
                New to KalaSetu?{' '}
                <button
                  type='button'
                  onClick={() => setMode('register')}
                  className='font-bold underline'
                  style={{ color: '#8b6914' }}
                >
                  Register as an artisan
                </button>
              </p>
            ) : (
              <div
                className='mt-5 rounded-xl px-4 py-3 text-xs text-center leading-relaxed'
                style={{ background: '#fff8ee', border: '1px solid #e8d5a3', color: '#7a5c3a' }}
              >
                ⚠️ Restricted to KalaSetu administrators only.<br />All sessions are monitored.
              </div>
            )}
          </>
        )}

        {registering && (
          <>
            <h2 className='text-lg font-bold mb-0.5' style={{ color: '#2c1a0e' }}>Join KalaSetu</h2>
            <p className='text-xs mb-6' style={{ color: '#7a5c3a' }}>
              Tell us about yourself and your craft. Our team reviews every profile before it goes live.
            </p>

            <form onSubmit={onRegisterSubmit} className='flex flex-col gap-4'>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <FormField label='Full Name' required>
                  <input value={reg.name} onChange={setField('name')} className={inputClass} style={inputStyle}
                    type='text' placeholder='e.g., Meera Devi' required />
                </FormField>
                <FormField label='Email Address' required>
                  <input value={reg.email} onChange={setField('email')} className={inputClass} style={inputStyle}
                    type='email' placeholder='you@example.com' required />
                </FormField>
                <PasswordInput value={reg.password} onChange={setField('password')} placeholder='At least 8 characters' />
                <PasswordInput label='Confirm Password' value={reg.confirm} onChange={setField('confirm')} placeholder='Repeat password' />
              </div>

              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <FormField label='Your Craft' required>
                  <input value={reg.craft} onChange={setField('craft')} className={inputClass} style={inputStyle}
                    type='text' placeholder='e.g., Blue pottery' required />
                </FormField>
                <FormField label='State' required>
                  <input value={reg.state} onChange={setField('state')} className={inputClass} style={inputStyle}
                    type='text' placeholder='e.g., Rajasthan' required />
                </FormField>
                <FormField label='Village / Town'>
                  <input value={reg.village} onChange={setField('village')} className={inputClass} style={inputStyle}
                    type='text' placeholder='e.g., Jaipur' />
                </FormField>
                <FormField label='Mobile Number'>
                  <input value={reg.phone} onChange={setField('phone')} className={inputClass} style={inputStyle}
                    type='tel' placeholder='10-digit number' />
                </FormField>
              </div>

              <FormField label='Languages You Speak' hint='Separate with commas, e.g. Hindi, Marwari'>
                <input value={reg.languages} onChange={setField('languages')} className={inputClass} style={inputStyle}
                  type='text' placeholder='Hindi, Marwari' />
              </FormField>

              <FormField label='Your Story' hint='Who taught you? How long have you practised this craft? Buyers read this on your profile.'>
                <textarea value={reg.story} onChange={setField('story')} className={inputClass}
                  style={{ ...inputStyle, resize: 'vertical', minHeight: '90px' }} maxLength={2000}
                  placeholder='Share your craft journey…' />
              </FormField>

              <FormField label='UPI ID' hint='Optional for now. Used later to pay you. Only the KalaSetu team can see it.'>
                <input value={reg.upiId} onChange={setField('upiId')} className={inputClass} style={inputStyle}
                  type='text' placeholder='name@bank' />
              </FormField>

              <FormField label='Profile Photo' hint='JPG, PNG or WEBP, up to 5 MB'>
                <input type='file' accept='image/jpeg,image/png,image/webp' onChange={onPhotoChange}
                  className='text-xs' style={{ color: '#7a5c3a' }} />
              </FormField>

              <button
                type='submit'
                disabled={loading}
                className='w-full py-3 rounded-lg text-sm font-bold transition-all duration-200 mt-2 active:scale-[.98] disabled:opacity-60'
                style={primaryBtnStyle}
              >
                {loading ? 'Creating account…' : 'Create Artisan Account'}
              </button>
            </form>

            <p className='mt-5 text-xs text-center' style={{ color: '#7a5c3a' }}>
              Already registered?{' '}
              <button
                type='button'
                onClick={() => setMode('login')}
                className='font-bold underline'
                style={{ color: '#8b6914' }}
              >
                Sign in
              </button>
            </p>
          </>
        )}
      </div>

      <p className='mt-8 text-xs italic' style={{ color: '#9a7d50', fontFamily: 'Georgia, serif' }}>
        Every Purchase Preserves a Tradition.
      </p>
    </div>
  )
}

export default Login
