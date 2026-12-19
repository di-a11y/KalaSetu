import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
    name: {type: String, required: true},
    description: {type: String, required: true},
    price: {type: Number, required: true},
    images: {type: Array, required: true},
    category: {type: String, required: true},
    subCategory: {type: String, required: true},
    sizes: {type: Array, required: true},
    bestSeller: {type: Boolean},
    // Who a clothing item is for. Older products kept this in `category` (Women / Men / Kids).
    gender: {type: String, enum: ['', 'Women', 'Men', 'Kids', 'Unisex'], default: ''},
    // Was set by addProduct but missing from the schema, so Mongoose silently dropped it
    date: {type: Number, default: Date.now},

    // ── Marketplace: who made it ──
    // null = a KalaSetu "house" product (added by admin, no artisan attached)
    artisanId: {type: mongoose.Schema.Types.ObjectId, ref: 'artisan', default: null, index: true},

    // ── Story-first / craft details (the "Know the Craft" section reads these) ──
    craftDescription: {type: String, default: ''},
    craftVideo: {type: String, default: ''},
    craftThumbnail: {type: String, default: ''},
    region: {type: String, default: ''},
    materials: {type: [String], default: []},

    // ── Made-to-order ──
    madeToOrder: {type: Boolean, default: false},
    leadTimeDays: {type: Number, default: 0},
})

const productModel = mongoose.models.product || mongoose.model("product", productSchema);

export default productModel;
