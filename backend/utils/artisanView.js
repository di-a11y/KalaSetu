// backend/utils/artisanView.js
//
// Decides which artisan fields each audience may see. Every response goes through
// one of these whitelists, so password / email / phone / UPI ID can never leak
// into a public API by accident.

// Small card shown on product pages and product lists (public)
export const artisanSummary = (a) => ({
    _id: a._id,
    name: a.name,
    craft: a.craft,
    state: a.state,
    village: a.village,
    photo: a.photo,
})

// Public artisan profile page (public, verified artisans only)
export const artisanProfile = (a) => ({
    ...artisanSummary(a),
    story: a.story,
    languages: a.languages,
    memberSince: a.createdAt,
})

// The artisan's own account, and the admin's review screen (never includes the password)
export const ownArtisan = (a) => ({
    ...artisanProfile(a),
    email: a.email,
    phone: a.phone,
    upiId: a.upiId,
    status: a.status,
    rejectionReason: a.rejectionReason,
    verifiedAt: a.verifiedAt,
})
