// backend/utils/orderPricing.js
//
// Single source of truth for order pricing. The server calculates the amount
// from product prices stored in MongoDB — NEVER from anything the browser sends.
// The same function can be reused later when you implement Razorpay/Stripe.

export const DELIVERY = {
    STANDARD_FEE: 99,
    EXPRESS_FEE: 199,
    FREE_STANDARD_ABOVE: 999,   // standard delivery is free when subtotal > 999
}

export const MAX_QTY_PER_LINE = 10

export const ALLOWED_PAYMENT_METHODS = ['cod', 'upi', 'card', 'netbanking', 'wallet', 'paylater']

export const calculateDeliveryFee = (subtotal, deliveryMethod) => {
    if (deliveryMethod === 'express') return DELIVERY.EXPRESS_FEE
    return subtotal > DELIVERY.FREE_STANDARD_ABOVE ? 0 : DELIVERY.STANDARD_FEE
}

/**
 * @param {Array}  requestedItems  what the client sent: only _id, size, quantity are used
 * @param {Map}    productsById    Map<string, product> loaded from the DB
 * @param {string} deliveryMethod  'standard' | 'express'
 * @returns {{ lines, subtotal, deliveryMethod, deliveryFee, amount }}
 * @throws Error with a user-friendly message when the cart is invalid
 */
export const calculateOrder = (requestedItems, productsById, deliveryMethod) => {

    if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
        throw new Error('Your cart is empty')
    }

    const lines = []
    let subtotal = 0

    for (const item of requestedItems) {

        const product = productsById.get(String(item?._id))
        if (!product) {
            throw new Error('A product in your cart is no longer available')
        }

        const quantity = Number(item.quantity)
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_LINE) {
            throw new Error(`Invalid quantity for ${product.name}`)
        }

        // Only enforce size when the product actually has sizes
        if (product.sizes?.length && !product.sizes.includes(item.size)) {
            throw new Error(`Invalid size for ${product.name}`)
        }

        if (!Number.isFinite(product.price) || product.price < 0) {
            throw new Error(`Price unavailable for ${product.name}`)
        }

        subtotal += product.price * quantity

        // Snapshot built from DB values (not client values), so the saved order
        // can't contain forged names/prices. Fields match what both Orders pages read.
        lines.push({
            _id: String(product._id),
            artisanId: product.artisanId ? String(product.artisanId) : null,  // who made it (null = KalaSetu house product)
            name: product.name,
            price: product.price,
            images: product.images,
            category: product.category,
            subCategory: product.subCategory,
            size: item.size,
            quantity,
        })
    }

    const method = deliveryMethod === 'express' ? 'express' : 'standard'
    const deliveryFee = calculateDeliveryFee(subtotal, method)

    return {
        lines,
        subtotal,
        deliveryMethod: method,
        deliveryFee,
        amount: subtotal + deliveryFee,
    }
}
