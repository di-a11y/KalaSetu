import express from "express";
import { placeOrder, getDeliveryConfig, placeOrderStripe, placeOrderRazorpay, allOrders, userOrders, updateStatus, sellerOrders, getUpiConfigHandler, upiPayLink, upiStatus, upiCollect, upiDemoConfirm, upiCancel, markPaid } from "../controllers/orderController.js";
import  adminAuth  from "../middleware/adminAuth.js";
import authUser from "../middleware/auth.js";
import { artisanAuth } from "../middleware/artisanAuth.js";
import { describeUpiConfig } from "../utils/upi.js";

const orderRouter = express.Router();

// Printed once when the backend starts, so a missing UPI setting is obvious
console.log(describeUpiConfig());

//Public: delivery rules (used by Cart + Checkout)
orderRouter.get('/delivery-config', getDeliveryConfig)

//Admin Features
orderRouter.get('/list',adminAuth,allOrders)
orderRouter.post('/status',adminAuth,updateStatus)
orderRouter.post('/mark-paid',adminAuth,markPaid)

//Artisan: orders containing my items
orderRouter.get('/seller',artisanAuth,sellerOrders)

//payment features
orderRouter.post('/place',authUser,placeOrder)
orderRouter.post('/stripe',authUser,placeOrderStripe)
orderRouter.post('/razorpay',authUser,placeOrderRazorpay)

//UPI payment (customer)
orderRouter.get('/upi-config',getUpiConfigHandler)
orderRouter.post('/upi/pay-link',authUser,upiPayLink)
orderRouter.post('/upi/status',authUser,upiStatus)
orderRouter.post('/upi/collect',authUser,upiCollect)
orderRouter.post('/upi/demo-confirm',authUser,upiDemoConfirm)
orderRouter.post('/upi/cancel',authUser,upiCancel)

//user Feature
orderRouter.post('/userOrders',authUser,userOrders)

export default orderRouter;
