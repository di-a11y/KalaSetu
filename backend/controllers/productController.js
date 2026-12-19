import mongoose from 'mongoose'
import validator from 'validator'
import productModel from '../models/productModel.js'
import artisanModel from '../models/artisanModel.js'
import { uploadToCloudinary } from '../utils/uploadImage.js'
import { artisanSummary } from '../utils/artisanView.js'
import { SIZE_PATTERN, text, parseList, toBool } from '../utils/validators.js'

// Validates product fields. With { partial: true } only the fields that were sent are checked
// (used by updateProduct).
const validateProduct = (body, { partial = false } = {}) => {
    const data = {}
    const has = (key) => body[key] !== undefined

    const strings = [
        // key, label, min, max, required
        ['name',             'Name',             2, 120,  true],
        ['description',      'Description',      1, 3000, true],
        ['category',         'Category',         1, 60,   true],
        ['subCategory',      'Sub-category',     1, 60,   true],
        ['craftDescription', 'Craft description', 0, 3000, false],
        ['region',           'Region',           0, 80,   false],
    ]
    for (const [key, label, min, max, required] of strings) {
        if (!has(key)) {
            if (!partial && required) return { error: `${label} is required` }
            continue
        }
        const value = text(body[key])
        if (value.length < min || value.length > max) {
            return { error: min ? `${label} must be ${min}–${max} characters` : `${label} must be at most ${max} characters` }
        }
        data[key] = value
    }

    if (has('price')) {
        const price = Number(body.price)
        if (!Number.isFinite(price) || price <= 0 || price > 1000000) {
            return { error: 'Price must be a number between 1 and 1,000,000' }
        }
        data.price = price
    } else if (!partial) {
        return { error: 'Price is required' }
    }

    if (has('sizes')) {
        let sizes = body.sizes
        if (typeof sizes === 'string') {
            try { sizes = JSON.parse(sizes) } catch { return { error: 'Invalid sizes' } }
        }
        if (!Array.isArray(sizes) || sizes.length > 12 || !sizes.every((s) => typeof s === 'string' && SIZE_PATTERN.test(s))) {
            return { error: 'Invalid sizes' }
        }
        data.sizes = sizes
    } else if (!partial) {
        return { error: 'Sizes are required' }
    }

    // Only https links, so a "javascript:" or "data:" URL can never end up inside a page
    for (const [key, label] of [['craftVideo', 'Craft video'], ['craftThumbnail', 'Craft thumbnail']]) {
        if (has(key)) {
            const url = text(body[key])
            if (url && !validator.isURL(url, { protocols: ['https'], require_protocol: true })) {
                return { error: `${label} must be a valid https link` }
            }
            data[key] = url
        }
    }

    if (has('materials')) {
        const materials = parseList(body.materials)
        if (materials.length > 10 || materials.some((m) => m.length > 40)) return { error: 'Please list up to 10 materials' }
        data.materials = materials
    }

    if (has('gender')) {
        const gender = text(body.gender)
        if (!['', 'Women', 'Men', 'Kids', 'Unisex'].includes(gender)) {
            return { error: 'Gender must be Women, Men, Kids or Unisex' }
        }
        data.gender = gender
    }

    if (has('madeToOrder')) data.madeToOrder = toBool(body.madeToOrder)
    if (has('bestSeller')) data.bestSeller = toBool(body.bestSeller)

    if (has('leadTimeDays')) {
        const days = Number(body.leadTimeDays)
        if (!Number.isInteger(days) || days < 0 || days > 120) return { error: 'Lead time must be 0–120 days' }
        data.leadTimeDays = days
    }

    if (!partial && data.madeToOrder && !(data.leadTimeDays > 0)) {
        return { error: 'Tell buyers how many days a made-to-order item takes' }
    }

    return { data }
}

// Adds a small public `artisan` card to each product.
// With publicOnly, products whose artisan is unverified / rejected / deleted are left out,
// so a rejected artisan's products disappear from the shop automatically.
// Products with no artisanId are KalaSetu house products and always show.
const attachArtisans = async (products, { publicOnly }) => {
    const ids = [...new Set(products.map((p) => p.artisanId).filter(Boolean).map(String))]
    const artisans = ids.length ? await artisanModel.find({ _id: { $in: ids } }).lean() : []
    const byId = new Map(artisans.map((a) => [String(a._id), a]))

    const result = []
    for (const product of products) {
        if (!product.artisanId) {
            result.push({ ...product, artisan: null })
            continue
        }
        const artisan = byId.get(String(product.artisanId))
        if (publicOnly && (!artisan || artisan.status !== 'verified')) continue
        result.push({ ...product, artisan: artisan ? artisanSummary(artisan) : null })
    }
    return result
}

// function for add product  (admin or artisan)
const addProduct = async (req, res) => {
    try {
        const seller = req.seller
        let artisanId = null

        if (seller.role === 'artisan') {
            if (req.artisan.status !== 'verified') {
                return res.json({
                    success: false,
                    message: 'Your profile is awaiting verification by the KalaSetu team. You can publish products once it is approved.',
                })
            }
            artisanId = req.artisan._id
        } else if (req.body.artisanId) {
            // admin adding a product on behalf of an artisan
            if (!mongoose.isValidObjectId(req.body.artisanId)) {
                return res.json({ success: false, message: 'Invalid artisan' })
            }
            const artisan = await artisanModel.findById(req.body.artisanId)
            if (!artisan || artisan.status !== 'verified') {
                return res.json({ success: false, message: 'Artisan not found or not verified' })
            }
            artisanId = artisan._id
        }

        const { data, error } = validateProduct(req.body)
        if (error) return res.json({ success: false, message: error })

        // "Best seller" is a homepage promotion, so only admin can set it
        if (seller.role !== 'admin') delete data.bestSeller

        const files = ['image1', 'image2', 'image3', 'image4']
            .map((field) => req.files?.[field]?.[0])
            .filter(Boolean)
        if (files.length === 0) {
            return res.json({ success: false, message: 'Add at least one product image' })
        }

        const images = await Promise.all(files.map((file) => uploadToCloudinary(file, 'kalasetu/products')))

        const product = new productModel({ ...data, images, artisanId, date: Date.now() })
        await product.save()

        res.json({ success: true, message: 'Product added successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for list products  (public shop)
const listProducts = async (req, res) => {
    try {
        const products = await productModel.find({}).lean()
        res.json({ success: true, products: await attachArtisans(products, { publicOnly: true }) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// GET /api/product/mine  (admin: every product, artisan: only their own — whatever their status)
const listMyProducts = async (req, res) => {
    try {
        const filter = req.seller.role === 'artisan' ? { artisanId: req.seller.id } : {}
        const products = await productModel.find(filter).sort({ date: -1 }).lean()
        res.json({ success: true, products: await attachArtisans(products, { publicOnly: false }) })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for removing product  (admin: any, artisan: only their own)
const removeProduct = async (req, res) => {
    try {
        const { id } = req.body
        if (!mongoose.isValidObjectId(id)) return res.json({ success: false, message: 'Invalid product' })

        const product = await productModel.findById(id).lean()
        if (!product) return res.json({ success: false, message: 'Product not found' })

        if (req.seller.role === 'artisan' && String(product.artisanId) !== req.seller.id) {
            return res.json({ success: false, message: 'You can only remove your own products' })
        }

        await productModel.findByIdAndDelete(id)
        res.json({ success: true, message: 'Product removed successfully' })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// POST /api/product/update  { id, ...fields to change }  (admin: any, artisan: only their own)
// Images aren't changed here (add them again by creating a new product) to keep this simple.
const updateProduct = async (req, res) => {
    try {
        const { id } = req.body
        if (!mongoose.isValidObjectId(id)) return res.json({ success: false, message: 'Invalid product' })

        const product = await productModel.findById(id).lean()
        if (!product) return res.json({ success: false, message: 'Product not found' })

        if (req.seller.role === 'artisan' && String(product.artisanId) !== req.seller.id) {
            return res.json({ success: false, message: 'You can only edit your own products' })
        }

        const { data, error } = validateProduct(req.body, { partial: true })
        if (error) return res.json({ success: false, message: error })

        if (req.seller.role !== 'admin') delete data.bestSeller

        if (Object.keys(data).length === 0) {
            return res.json({ success: false, message: 'Nothing to update' })
        }

        const updated = await productModel.findByIdAndUpdate(id, { $set: data }, { new: true, runValidators: true }).lean()
        res.json({ success: true, message: 'Product updated', product: updated })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// function for single product info  (public)
const singleProduct = async (req, res) => {
    try {
        const { productId } = req.body
        if (!mongoose.isValidObjectId(productId)) return res.json({ success: false, message: 'Product not found' })

        const product = await productModel.findById(productId).lean()
        if (!product) return res.json({ success: false, message: 'Product not found' })

        const [visible] = await attachArtisans([product], { publicOnly: true })
        if (!visible) return res.json({ success: false, message: 'Product not found' })

        res.json({ success: true, product: visible })

    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

export { addProduct, listProducts, listMyProducts, removeProduct, updateProduct, singleProduct }
