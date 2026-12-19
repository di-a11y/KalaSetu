// backend/middleware/artisanAuth.js
//
// artisanAuth -> artisans only        (sets req.artisan)
// sellerAuth  -> admin OR artisan     (sets req.seller = { role, id }, and req.artisan for artisans)
//
// The artisan is re-loaded from the database on every request, so a rejected
// artisan loses access immediately instead of when the token expires.

import artisanModel from '../models/artisanModel.js'
import { verifyToken } from '../utils/tokens.js'

const NOT_AUTHORIZED = { success: false, message: 'Not authorized, please log in again' }
const EXPIRED = { success: false, message: 'Session expired, please log in again' }

const loadArtisan = async (decoded) => {
    const artisan = await artisanModel.findById(decoded.id).select('-password')
    if (!artisan || artisan.status === 'rejected') return null
    return artisan
}

export const artisanAuth = async (req, res, next) => {
    try {
        const { token } = req.headers
        if (!token) return res.json(NOT_AUTHORIZED)

        const decoded = verifyToken(token)
        if (decoded?.role !== 'artisan') return res.json(NOT_AUTHORIZED)

        const artisan = await loadArtisan(decoded)
        if (!artisan) return res.json(NOT_AUTHORIZED)

        req.artisan = artisan
        req.seller = { role: 'artisan', id: String(artisan._id) }
        next()
    } catch (error) {
        res.json(EXPIRED)
    }
}

export const sellerAuth = async (req, res, next) => {
    try {
        const { token } = req.headers
        if (!token) return res.json(NOT_AUTHORIZED)

        const decoded = verifyToken(token)

        if (decoded?.role === 'admin') {
            req.seller = { role: 'admin' }
            return next()
        }

        if (decoded?.role === 'artisan') {
            const artisan = await loadArtisan(decoded)
            if (!artisan) return res.json(NOT_AUTHORIZED)
            req.artisan = artisan
            req.seller = { role: 'artisan', id: String(artisan._id) }
            return next()
        }

        return res.json(NOT_AUTHORIZED)
    } catch (error) {
        res.json(EXPIRED)
    }
}
