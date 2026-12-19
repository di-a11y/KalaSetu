// backend/models/artisanModel.js
import mongoose from 'mongoose'

const artisanSchema = new mongoose.Schema({
    name:      { type: String, required: true, trim: true },
    email:     { type: String, required: true, unique: true, lowercase: true, trim: true },
    password:  { type: String, required: true },          // bcrypt hash, never sent to any client
    phone:     { type: String, default: '' },
    craft:     { type: String, required: true, trim: true },  // e.g. Pottery, Madhubani painting
    state:     { type: String, required: true, trim: true },
    village:   { type: String, default: '' },
    story:     { type: String, default: '' },             // the artisan's own story (story-first pages)
    photo:     { type: String, default: '' },
    languages: { type: [String], default: [] },
    upiId:     { type: String, default: '' },             // used later for T+2 payouts; admin-only
    // pending  -> just registered, can log in but cannot publish products
    // verified -> approved by admin; products are public
    // rejected -> not approved; products hidden
    status:    { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending', index: true },
    rejectionReason: { type: String, default: '' },
    verifiedAt: { type: Date },
}, { timestamps: true })

const artisanModel = mongoose.models.artisan || mongoose.model('artisan', artisanSchema)

export default artisanModel
