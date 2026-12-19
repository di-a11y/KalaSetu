import mongoose from "mongoose";
import orderModel from "../models/orderModel.js";
import userModel from "../models/userModel.js";
import productModel from "../models/productModel.js";
import { calculateOrder, ALLOWED_PAYMENT_METHODS, DELIVERY } from "../utils/orderPricing.js";
import { getUpiConfig, isValidVpa, buildUpiLink, upiRef } from "../utils/upi.js";
import { text } from "../utils/validators.js";

// What the checkout needs to show a UPI payment (QR code, amount, countdown).
// Built from the SAVED order, never from anything the browser sent.
const paymentPayload = (order, config) => {
    const isUpi = order.paymentMethod === "upi"
    return {
        method: order.paymentMethod,
        // only UPI has a QR code / payment link
        link: isUpi
            ? buildUpiLink({
                vpa: config.vpa,
                name: config.name,
                amount: order.amount,
                ref: upiRef(order._id),
                note: `KalaSetu order ${String(order._id).slice(-8).toUpperCase()}`,
            })
            : undefined,
        amount: order.amount,
        payeeName: config.name,
        payeeVpa: isUpi ? config.vpa : undefined,
        ref: upiRef(order._id),
        expiresAt: order.upiExpiresAt,
        demo: config.demo,
        collectEnabled: isUpi && config.collectEnabled,
        vpa: order.upiVpa || "",
    }
}

// An order only COUNTS once it is placed: cash on delivery straight away, online payments once paid.
// Unpaid online orders (waiting at the payment window, cancelled, abandoned) stay hidden from
// customers and artisans so nobody ships or tracks something that was never paid for.
const isPlaced = (order) => order.paymentMethod === "cod" || order.payment === true

const METHOD_LABELS = { card: "Card", netbanking: "Net banking", wallet: "Wallet", paylater: "Pay Later" }

// placing order (COD, UPI, ...)
const placeOrder = async (req, res) => {

    try{

        // NOTE: `amount` and `deliveryFee` are deliberately NOT read from req.body.
        // Whatever the browser sends for money is ignored; we recompute from the DB.
        const { userId, items, address, paymentMethod, deliveryMethod, upiMode, upiId } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.json({ success:false, message:"Your cart is empty" })
        }

        // 1) Load the real products from the database
        const ids = [...new Set(items.map(item => String(item?._id)))]

        if (!ids.every(id => mongoose.isValidObjectId(id))) {
            return res.json({ success:false, message:"Invalid product in cart" })
        }

        const dbProducts = await productModel.find({ _id: { $in: ids } }).lean()
        const productsById = new Map(dbProducts.map(p => [String(p._id), p]))

        // 2) Calculate subtotal + delivery + total on the server
        const order = calculateOrder(items, productsById, deliveryMethod)

        // 3) Never store an unknown payment method string from the client
        const method = String(paymentMethod || "").toLowerCase()
        const finalMethod = ALLOWED_PAYMENT_METHODS.includes(method) ? method : "cod"

        // 3b) Online payment: it must be paid at checkout. Check it is available BEFORE saving anything.
        const online = finalMethod !== "cod"
        const wantsUpi = finalMethod === "upi"
        const upiConfig = getUpiConfig()
        let customerVpa = ""

        // Cards, net banking, wallets and pay later are not connected to a payment gateway yet.
        // Only demo mode can simulate them. Otherwise refuse, so we never create an order
        // that counts as "placed" without being paid.
        if (online && !wantsUpi && !upiConfig.demo) {
            return res.json({ success:false, message:`${METHOD_LABELS[finalMethod] || "Online"} payments are not available yet. Please pay with UPI or choose Cash on Delivery.` })
        }

        if (wantsUpi) {
            if (!upiConfig.enabled) {
                return res.json({ success:false, message:"UPI payments are not available right now. Please choose another payment method." })
            }
            if (upiMode === "vpa") {
                if (!upiConfig.collectEnabled) {
                    return res.json({ success:false, message:"Paying with a UPI ID is not available yet. Please scan the QR code instead." })
                }
                if (!isValidVpa(upiId)) {
                    return res.json({ success:false, message:"Enter a valid UPI ID, like name@bank" })
                }
                customerVpa = upiId.trim()
            }
        }

        const orderData = {
            userId,
            items: order.lines,
            subtotal: order.subtotal,
            deliveryMethod: order.deliveryMethod,
            deliveryFee: order.deliveryFee,
            amount: order.amount,
            address,
            paymentMethod: finalMethod,
            // Still always false here. "Paid" must only be set after a verified
            // Razorpay/Stripe webhook — never because the client picked a method.
            payment: false,
            paymentStatus: "pending",
            date: Date.now(),
        }

        if (online) {
            orderData.upiVpa = customerVpa
            orderData.upiExpiresAt = Date.now() + upiConfig.windowMinutes * 60 * 1000
        }

        const neworder = new orderModel(orderData)
        await neworder.save()

        // Cash on delivery is placed right away, so the bag is emptied now. For online payments the bag
        // is only emptied once the payment succeeds (clearCartAfterPayment), so a customer who cancels
        // at the payment window keeps everything in their bag.
        if (!online) {
            await userModel.findByIdAndUpdate(userId, {cartData:{}})
        }

        const result = { success:true, message:"Order Placed Successfully", amount: order.amount, orderId: neworder._id }
        // Online payment: the checkout now opens the payment window for this order
        if (online) {
            result.message = "Complete the payment to place your order"
            result.payment = paymentPayload(neworder, upiConfig)
        }

        res.json(result)

    } catch(error){
        console.log(error)
        res.json({success:false, message:error.message})
    }

}



// Public: lets the frontend show the SAME delivery rules the server charges,
// so the numbers live in one place (utils/orderPricing.js) and can't drift apart.
const getDeliveryConfig = async (req, res) => {
    res.json({ success:true, delivery: DELIVERY })
}



// placing order using Stripe method
const placeOrderStripe = async (req, res) => {}



// placing order using Razorpay method
const placeOrderRazorpay = async (req, res) => {}


// All orders data for Admin Panel
const allOrders = async (req, res) => {

    try{

        // FIX: variable was declared as `order` but the response
        // referenced `orders`, which doesn't exist — this threw
        // a ReferenceError on every call.
        const orders = await orderModel.find({})
        res.json({ success:true, orders })

    } catch(error){
        console.log(error)
        res.json({ success:false, message:error.message })
    }

}

// user order Data for frontend
const userOrders = async (req, res) => {
    try{

        const { userId } = req.body;

        // Only orders that are really placed (cash on delivery, or paid online)
        const orders = (await orderModel.find({ userId })).filter(isPlaced);
        res.json({ success:true, orders })

    } catch(error){
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// update order status from Admin Panel
const updateStatus = async (req, res) => {
    try {
    const { orderId, status } = req.body;

    await orderModel.findByIdAndUpdate(orderId, { status });

    res.json({ success: true, message: 'Status Updated' });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: error.message });
  }
}

// GET /api/order/seller  (artisan) — orders that contain this artisan's items.
// Each order is trimmed to what the artisan needs to prepare and ship THEIR items:
// only their own lines, the delivery address, and the status. No customer account id,
// no other artisans' items, no prices of other sellers' goods.
const sellerOrders = async (req, res) => {
    try {
        const sellerId = req.seller.id
        // Artisans only ever see orders that are really placed, never ones still waiting for payment
        const orders = (await orderModel.find({ 'items.artisanId': sellerId }).sort({ date: -1 }).lean()).filter(isPlaced)

        const result = orders.map((order) => {
            const items = order.items.filter((item) => item.artisanId === sellerId)
            return {
                _id: order._id,
                date: order.date,
                status: order.status,
                paymentMethod: order.paymentMethod,
                payment: order.payment,
                paymentStatus: order.paymentStatus || (order.payment ? 'paid' : 'pending'),
                address: order.address,
                items,
                sellerSubtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
            }
        })

        res.json({ success: true, orders: result })
    } catch (error) {
        console.log(error)
        res.json({ success: false, message: error.message })
    }
}

// ───────────────────────── UPI payment ─────────────────────────

const paymentStatusOf = (order) => order.paymentStatus || (order.payment ? "paid" : "pending")

// Called whenever an online payment succeeds: the order is now placed, so empty the customer's bag.
const clearCartAfterPayment = async (order) => {
    if (order.paymentMethod !== "cod") {
        await userModel.findByIdAndUpdate(order.userId, { cartData: {} })
    }
}

// Loads the logged-in customer's OWN online-payment order (nobody can touch someone else's).
// Used for every online method (UPI, card, net banking ...), not only UPI.
const loadOwnUpiOrder = async (req, res) => {
    const { userId, orderId } = req.body
    if (!mongoose.isValidObjectId(orderId)) {
        res.json({ success:false, message:"Order not found" })
        return null
    }
    const order = await orderModel.findOne({ _id: orderId, userId }).lean()
    if (!order || order.paymentMethod === "cod") {
        res.json({ success:false, message:"Order not found" })
        return null
    }
    return order
}

// Public: what the checkout may offer (never includes the merchant UPI ID)
const getUpiConfigHandler = async (req, res) => {
    const { enabled, demo, collectEnabled, name, windowMinutes } = getUpiConfig()
    res.json({ success:true, upi: { enabled, demo, collectEnabled, merchantName: name, windowMinutes } })
}

// POST /api/order/upi/pay-link  { orderId }
// (Re)opens the payment window for an unpaid UPI order, e.g. "Pay now" from My Orders.
const upiPayLink = async (req, res) => {
    try {
        const order = await loadOwnUpiOrder(req, res)
        if (!order) return

        if (paymentStatusOf(order) === "paid") {
            return res.json({ success:false, paid:true, message:"This order is already paid" })
        }
        if (paymentStatusOf(order) === "cancelled") {
            return res.json({ success:false, cancelled:true, message:"This payment was cancelled. Please place the order again." })
        }

        const config = getUpiConfig()
        if (order.paymentMethod === "upi" ? !config.enabled : !config.demo) {
            return res.json({ success:false, message:"This payment method is not available right now." })
        }

        let current = order
        const expired = !order.upiExpiresAt || order.upiExpiresAt < Date.now()

        if (expired || paymentStatusOf(order) === "failed") {
            current = await orderModel.findOneAndUpdate(
                { _id: order._id, paymentStatus: { $ne: "paid" } },
                { $set: { paymentStatus: "pending", upiExpiresAt: Date.now() + config.windowMinutes * 60 * 1000 } },
                { new: true }
            ).lean()
            if (!current) return res.json({ success:false, paid:true, message:"This order is already paid" })
        }

        res.json({ success:true, payment: paymentPayload(current, config) })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// POST /api/order/upi/status  { orderId }   (the checkout checks this every few seconds)
const upiStatus = async (req, res) => {
    try {
        const order = await loadOwnUpiOrder(req, res)
        if (!order) return

        const paymentStatus = paymentStatusOf(order)
        res.json({
            success: true,
            paymentStatus,
            payment: paymentStatus === "paid",
            expired: paymentStatus === "pending" && (order.upiExpiresAt || 0) < Date.now(),
        })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// POST /api/order/upi/collect  { orderId, vpa }
// "Pay with UPI ID": asks the customer's UPI app to approve the payment.
// Sending that request needs a payment gateway, so for now it only works in demo mode.
const upiCollect = async (req, res) => {
    try {
        const config = getUpiConfig()
        if (!config.collectEnabled) {
            return res.json({ success:false, message:"Paying with a UPI ID is not available yet. Please scan the QR code instead." })
        }

        const vpa = text(req.body.vpa)
        if (!isValidVpa(vpa)) {
            return res.json({ success:false, message:"Enter a valid UPI ID, like name@bank" })
        }

        const order = await loadOwnUpiOrder(req, res)
        if (!order) return
        if (order.paymentMethod !== "upi") {
            return res.json({ success:false, message:"Order not found" })
        }
        if (paymentStatusOf(order) === "paid") {
            return res.json({ success:false, paid:true, message:"This order is already paid" })
        }
        if (paymentStatusOf(order) === "cancelled") {
            return res.json({ success:false, cancelled:true, message:"This payment was cancelled." })
        }

        await orderModel.findOneAndUpdate({ _id: order._id, paymentStatus: { $nin: ["paid", "cancelled"] } }, { $set: { upiVpa: vpa } })
        res.json({ success:true, message:`Payment request sent to ${vpa}` })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// POST /api/order/upi/demo-confirm  { orderId, outcome: "success" | "failure" }
// DEMO ONLY: pretends the customer approved (or declined) the payment. Refused whenever demo
// mode is off, and demo mode can never be on in production (see utils/upi.js).
const upiDemoConfirm = async (req, res) => {
    try {
        if (!getUpiConfig().demo) {
            return res.json({ success:false, message:"Not available" })
        }
        if (!["success", "failure"].includes(req.body.outcome)) {
            return res.json({ success:false, message:"Invalid outcome" })
        }

        const order = await loadOwnUpiOrder(req, res)
        if (!order) return
        if (paymentStatusOf(order) === "paid") {
            return res.json({ success:true, paymentStatus:"paid", message:"Already paid" })
        }
        if (paymentStatusOf(order) === "cancelled") {
            return res.json({ success:false, cancelled:true, message:"This payment was cancelled." })
        }

        const changes = req.body.outcome === "success"
            ? { payment: true, paymentStatus: "paid", paidAt: Date.now(), paymentRef: `DEMO-${upiRef(order._id)}` }
            : { payment: false, paymentStatus: "failed" }

        const updated = await orderModel.findOneAndUpdate(
            { _id: order._id, paymentStatus: { $nin: ["paid", "cancelled"] } },
            { $set: changes },
            { new: true }
        ).lean()

        // The payment went through: the order is now placed, so empty the bag
        if (updated && updated.payment === true) await clearCartAfterPayment(updated)

        res.json({ success:true, paymentStatus: updated ? paymentStatusOf(updated) : "paid" })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// POST /api/order/mark-paid  { orderId, reference }   (admin)
// For when the money arrived in your bank (a customer scanned the QR and paid): the admin
// checks the bank / UPI app and marks the order paid, with the bank reference (UTR) if they have it.
const markPaid = async (req, res) => {
    try {
        const { orderId } = req.body
        const reference = text(req.body.reference)

        if (!mongoose.isValidObjectId(orderId)) {
            return res.json({ success:false, message:"Order not found" })
        }
        if (reference.length > 40 || !/^[A-Za-z0-9 .\-_]*$/.test(reference)) {
            return res.json({ success:false, message:"Reference can have letters, numbers and - _ . only (max 40)" })
        }

        const updated = await orderModel.findOneAndUpdate(
            { _id: orderId, paymentStatus: { $ne: "paid" }, payment: { $ne: true } },
            { $set: { payment: true, paymentStatus: "paid", paidAt: Date.now(), paymentRef: reference } },
            { new: true }
        ).lean()

        if (!updated) {
            const exists = await orderModel.findById(orderId).lean()
            return res.json(exists
                ? { success:true, message:"Order was already marked as paid" }
                : { success:false, message:"Order not found" })
        }

        // Money confirmed by the admin: the online order is now placed, so empty the customer's bag
        await clearCartAfterPayment(updated)

        res.json({ success:true, message:"Order marked as paid", order: { _id: updated._id, payment: true, paymentStatus: "paid", paymentRef: updated.paymentRef, paidAt: updated.paidAt } })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

// POST /api/order/upi/cancel  { orderId }
// The customer closed the payment window without paying. The order is dropped (it never counted as
// placed) and their bag stays exactly as it was. A payment that already went through can't be cancelled.
const upiCancel = async (req, res) => {
    try {
        const order = await loadOwnUpiOrder(req, res)
        if (!order) return

        if (paymentStatusOf(order) === "paid") {
            return res.json({ success:false, paid:true, message:"This order is already paid" })
        }

        await orderModel.findOneAndUpdate(
            { _id: order._id, paymentStatus: { $ne: "paid" } },
            { $set: { paymentStatus: "cancelled" } }
        )

        // If a payment landed at the very same moment, it wins
        const after = await orderModel.findById(order._id).lean()
        if (after && paymentStatusOf(after) === "paid") {
            return res.json({ success:false, paid:true, message:"This order is already paid" })
        }

        res.json({ success:true, message:"Payment cancelled" })
    } catch (error) {
        console.log(error)
        res.json({ success:false, message:error.message })
    }
}

export {
    placeOrder, getDeliveryConfig, placeOrderStripe, placeOrderRazorpay, allOrders, userOrders, updateStatus, sellerOrders,
    getUpiConfigHandler, upiPayLink, upiStatus, upiCollect, upiDemoConfirm, upiCancel, markPaid,
}
