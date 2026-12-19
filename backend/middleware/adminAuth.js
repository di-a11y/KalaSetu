// backend/middleware/adminAuth.js  (replaces the old version)
import { verifyToken } from '../utils/tokens.js'

const adminAuth = (req, res, next) => {
    try {
        const { token } = req.headers
        if (!token) {
            return res.json({ success: false, message: 'Not authorized, please log in again' })
        }
        const decoded = verifyToken(token)
        // Old-style admin tokens (a plain string) and customer / artisan tokens fail this check
        if (decoded?.role !== 'admin') {
            return res.json({ success: false, message: 'Not authorized, please log in again' })
        }
        req.seller = { role: 'admin' }
        next()
    } catch (error) {
        res.json({ success: false, message: 'Session expired, please log in again' })
    }
}

export default adminAuth
