import bcrypt from 'bcrypt'
import mongoose from 'mongoose'
import validator from 'validator'
import artisanModel from '../models/artisanModel.js'
import productModel from '../models/productModel.js'
import { signArtisanToken } from '../utils/tokens.js'
import { uploadToCloudinary } from '../utils/uploadImage.js'
import { artisanSummary, artisanProfile, ownArtisan } from '../utils/artisanView.js'
import { text, parseList } from '../utils/validators.js'

const UPI_PATTERN = /^[a-zA-Z0-9.\-_]{2,64}@[a-zA-Z]{2,32}$/
const STATUSES = ['pending', 'verified', 'rejected']

// Validates profile fields. With { partial: true } only the fields that were sent are checked
// (used when an artisan edits their profile).
const validateProfile = (body, { partial = false } = {}) => {
    const data = {}
    const has = (key) => body[key] !== undefined

    const rules = [
        // key, label, min, max, required
        ['name',    'Name',    2, 80,   true],
        ['craft',   'Craft',   2, 60,   true],
        ['state',   'State',   2, 60,   true],
        ['village', 'Village', 0, 80,   false],
        ['story',   'Story',   0, 2000, false],
    ]

    for (const [key, label, min, max, required] of rules) {
        if (!has(key)) {
            if (!partial && required) return { error: `${label} is required` }
            continue
        }
        const value = text(body[key])
        if (value.length < min || value.length > max) {
            return { error: min ? `${label} must be ${min}–${max} characters` : `${label} must be at most ${max} characters` }
        }
        if (required && !value) return { error: `${label} is required` }
        data[key] = value
    }

    if (has('phone')) {
        const phone = text(body.phone).replace(/[\s-]/g, '')
        if (phone && !validator.isMobilePhone(phone, 'en-IN')) return { error: 'Enter a valid Indian mobile number' }
        data.phone = phone
    }

    if (has('languages')) {
        const languages = parseList(body.languages)
        if (languages.length > 10 || languages.some((l) => l.length > 30)) return { error: 'Please list up to 10 languages' }
        data.languages = languages
    }

    if (has('upiId')) {
        const upiId = text(body.upiId)
        if (upiId && !UPI_PATTERN.test(upiId)) return { error: 'Enter a valid UPI ID (like name@bank)' }
        data.upiId = upiId
    }

    return { data }
}

// POST /api/artisan/register   (multipart: fields + optional "photo")
const registerArtisan = async (req, res) => {
    try {
        const email = text(req.body.email).toLowerCase()
        const password = req.body.password

        if (!validator.isEmail(email)) {
            return res.json({ success: false, message: 'Enter a valid email address' })
        }
        if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
            return res.json({ success: false, message: 'Password must be 8–72 characters' })
        }

        const { data, error } = validateProfile(req.body)
        if (error) return res.json({ success: false, message: error })

        if (await artisanModel.findOne({ email })) {
            return res.json({ success: false, message: 'An account with this email already exists' })
        }

        const photo = req.file ? await uploadToCloudinary(req.file, 'kalasetu/artisans') : ''
        const hashed = await bcrypt.hash(password, 12)

        const artisan = new artisanModel({ ...data, email, password: hashed, photo })

        try {
            await artisan.save()
        } catch (err) {
            if (err.code === 11000) {
                return res.json({ success: false, message: 'An account with this email already exists' })
            }
            throw err
        }

        res.json({
            success: true,
            message: 'Registered! You can start preparing your products. Your profile goes live once the KalaSetu team verifies it.',
            token: signArtisanToken(artisan._id),
            artisan: ownArtisan(artisan),
        })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// POST /api/artisan/login
const loginArtisan = async (req, res) => {
    try {
        const email = text(req.body.email).toLowerCase()
        const password = req.body.password

        const artisan = await artisanModel.findOne({ email })
        const ok = artisan && typeof password === 'string' && (await bcrypt.compare(password, artisan.password))

        // Same message for "no such email" and "wrong password" so nobody can probe which emails exist
        if (!ok) return res.json({ success: false, message: 'Invalid email or password' })

        // A rejected / revoked artisan can't use the panel (artisanAuth blocks them), so tell
        // them why here instead of letting them in and signing them straight back out.
        if (artisan.status === 'rejected') {
            const why = artisan.rejectionReason ? `: ${artisan.rejectionReason}` : ''
            return res.json({ success: false, message: `Your application was not approved${why}. Please contact KalaSetu support.` })
        }

        res.json({ success: true, token: signArtisanToken(artisan._id), artisan: ownArtisan(artisan) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// GET /api/artisan/me
const getMyProfile = async (req, res) => {
    res.json({ success: true, artisan: ownArtisan(req.artisan) })
}

// POST /api/artisan/me/update   (multipart: any profile fields + optional "photo")
// Email and status can't be changed here.
const updateMyProfile = async (req, res) => {
    try {
        const { data, error } = validateProfile(req.body, { partial: true })
        if (error) return res.json({ success: false, message: error })

        if (req.file) data.photo = await uploadToCloudinary(req.file, 'kalasetu/artisans')

        if (Object.keys(data).length === 0) {
            return res.json({ success: false, message: 'Nothing to update' })
        }

        const updated = await artisanModel.findByIdAndUpdate(req.artisan._id, { $set: data }, { new: true, runValidators: true })

        res.json({ success: true, message: 'Profile updated', artisan: ownArtisan(updated) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// GET /api/artisan/list   (public: verified artisans only, for a "Meet the artisans" page)
const listPublicArtisans = async (req, res) => {
    try {
        const artisans = await artisanModel.find({ status: 'verified' }).sort({ createdAt: -1 }).limit(100).lean()
        res.json({ success: true, artisans: artisans.map(artisanSummary) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// GET /api/artisan/:id   (public profile + their products; verified artisans only)
const getPublicArtisan = async (req, res) => {
    try {
        const { id } = req.params
        if (!mongoose.isValidObjectId(id)) return res.json({ success: false, message: 'Artisan not found' })

        const artisan = await artisanModel.findById(id).lean()
        if (!artisan || artisan.status !== 'verified') {
            return res.json({ success: false, message: 'Artisan not found' })
        }

        const products = await productModel.find({ artisanId: id }).lean()
        res.json({ success: true, artisan: artisanProfile(artisan), products })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// GET /api/artisan/admin/list?status=pending   (admin)
const listArtisansAdmin = async (req, res) => {
    try {
        const filter = STATUSES.includes(req.query.status) ? { status: req.query.status } : {}
        const artisans = await artisanModel.find(filter).sort({ createdAt: -1 }).lean()
        res.json({ success: true, artisans: artisans.map(ownArtisan) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// POST /api/artisan/admin/status   { artisanId, status, reason }   (admin)
const setArtisanStatus = async (req, res) => {
    try {
        const { artisanId, status } = req.body
        const reason = text(req.body.reason)

        if (!mongoose.isValidObjectId(artisanId)) return res.json({ success: false, message: 'Invalid artisan' })
        if (!STATUSES.includes(status)) return res.json({ success: false, message: 'Invalid status' })
        if (status === 'rejected' && reason.length < 5) {
            return res.json({ success: false, message: 'Please give the artisan a short reason (at least 5 characters)' })
        }

        const changes = { status, rejectionReason: status === 'rejected' ? reason : '' }
        if (status === 'verified') changes.verifiedAt = new Date()

        const updated = await artisanModel.findByIdAndUpdate(artisanId, { $set: changes }, { new: true })
        if (!updated) return res.json({ success: false, message: 'Artisan not found' })

        res.json({ success: true, message: `Artisan marked as ${status}`, artisan: ownArtisan(updated) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

export {
    registerArtisan, loginArtisan, getMyProfile, updateMyProfile,
    listPublicArtisans, getPublicArtisan, listArtisansAdmin, setArtisanStatus,
}
