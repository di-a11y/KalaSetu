// backend/utils/upi.js
//
// Everything about building a UPI payment request, in one place.
//
// A UPI QR code is just a link:  upi://pay?pa=<UPI ID>&pn=<name>&am=<amount>&cu=INR&tr=<reference>
// Any UPI app (Google Pay, PhonePe, Paytm, BHIM ...) that scans it opens with the payee and
// the exact amount already filled in. The link is built HERE, from the saved order, so the
// amount can't be changed from the browser.
//
// Settings (backend/.env):
//   UPI_MERCHANT_VPA   your receiving UPI ID, e.g. kalasetu@okaxis
//   UPI_MERCHANT_NAME  name shown in the payer's UPI app (default "KalaSetu")
//   UPI_MODE           set to "demo" to pretend payments succeed (never works when NODE_ENV=production)

export const VPA_PATTERN = /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/

export const isValidVpa = (value) => typeof value === 'string' && VPA_PATTERN.test(value.trim())

// How long a QR code stays valid
export const PAYMENT_WINDOW_MINUTES = 15

export const getUpiConfig = (env = process.env) => {
    // Demo mode lets the site simulate a payment. It can NEVER be switched on in production.
    // (Spaces and capital letters are ignored, so "Demo" and " demo " both work.)
    const mode = String(env.UPI_MODE || '').trim().toLowerCase()
    const production = String(env.NODE_ENV || '').trim().toLowerCase() === 'production'
    const demo = mode === 'demo' && !production

    const vpa = String(env.UPI_MERCHANT_VPA || (demo ? 'kalasetu.demo@upi' : '')).trim()
    const name = String(env.UPI_MERCHANT_NAME || 'KalaSetu').trim().slice(0, 40)

    return {
        demo,
        vpa,
        name,
        enabled: isValidVpa(vpa),
        // "Pay with a UPI ID" means sending the customer a payment request, which needs a payment
        // gateway. Until one is connected, it's only available in demo mode.
        collectEnabled: demo,
        windowMinutes: PAYMENT_WINDOW_MINUTES,
    }
}

// One line for the server console, so a missing setting is obvious instead of silent
export const describeUpiConfig = (config = getUpiConfig()) => {
    if (config.demo) return `UPI: ready in DEMO mode (payments are simulated, merchant ${config.vpa})`
    if (config.enabled) return `UPI: ready (QR payments to ${config.vpa}; confirm payments with "Mark as paid" in the admin panel)`
    return 'UPI: NOT set up, so shoppers see "UPI payments are not available". Add UPI_MODE=demo (for testing) or UPI_MERCHANT_VPA=yourid@bank to backend/.env, then restart the backend.'
}

// Unique reference for one order (UPI allows up to 35 letters/digits)
export const upiRef = (orderId) => `KS${String(orderId)}`.slice(0, 35)

export const buildUpiLink = ({ vpa, name, amount, ref, note }) => {
    const rupees = Number(amount)
    if (!isValidVpa(vpa)) throw new Error('UPI is not configured')
    if (!Number.isFinite(rupees) || rupees <= 0) throw new Error('Invalid amount')

    const enc = encodeURIComponent
    // `vpa` only contains letters, digits and . - _ @ (checked above), so it is safe as-is
    return `upi://pay?pa=${vpa}&pn=${enc(name)}&am=${rupees.toFixed(2)}&cu=INR&tr=${enc(ref)}&tn=${enc(note)}`
}
