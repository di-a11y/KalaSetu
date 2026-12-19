import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
    userId: {type: String, required: true },
    items: {type: Array, required: true },
    amount: {type: Number, required: true },
    subtotal: {type: Number },
    deliveryFee: {type: Number },
    deliveryMethod: {type: String },
    address: {type: Object, required: true },
    status: {type: String, required: true, default: 'Order Placed' },
    paymentMethod: {type: String, required: true },
    payment: {type: Boolean, required: true, default: false },
    date: {type: Number, required: true },

    // ── Online payment (UPI) ──
    // pending -> paid | failed | cancelled.  `payment` (true/false) stays the quick "is it paid" flag.
    // An online order only COUNTS as placed once it is paid; until then it is hidden from customers and artisans.
    paymentStatus: {type: String, enum: ['pending', 'paid', 'failed', 'cancelled'], default: 'pending' },
    paymentRef: {type: String, default: '' },     // bank / UPI reference (UTR) once paid
    paidAt: {type: Number },
    upiVpa: {type: String, default: '' },         // the customer's UPI ID, if they chose "Pay with UPI ID"
    upiExpiresAt: {type: Number },                // end of the current payment window (ms)
})

const orderModel = mongoose.models.order || mongoose.model('order', orderSchema);
export default orderModel;