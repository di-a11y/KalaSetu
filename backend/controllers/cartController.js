import mongoose from 'mongoose'
import userModel from '../models/userModel.js'
import { MAX_QTY_PER_LINE } from '../utils/orderPricing.js'

// Cart keys come straight from the browser, so validate them first:
// - itemId must be a real MongoDB ObjectId
// - size must be a short plain label (S, XL, One Size ...)
// This also blocks keys like "__proto__" or "constructor", which could
// otherwise be used to tamper with the server's objects (prototype pollution).
const SIZE_PATTERN = /^[A-Za-z0-9 .\-\/()]{1,12}$/

const isValidCartKey = (itemId, size) =>
    mongoose.isValidObjectId(itemId) &&
    typeof size === 'string' &&
    SIZE_PATTERN.test(size)

// add products to user cart
const addToCart = async(req,res) => {
    try{
        const {userId, itemId, size} = req.body;

        if (!isValidCartKey(itemId, size)) {
            return res.json({success:false, message:"Invalid item"})
        }

        const userData = await userModel.findById(userId);
        const cartData = userData.cartData || {};

        if(cartData[itemId]){
            if(cartData[itemId][size]){
                // Same limit the order step enforces, so the cart can't hold
                // a quantity that checkout would later reject.
                if (cartData[itemId][size] >= MAX_QTY_PER_LINE) {
                    return res.json({success:false, message:`Maximum ${MAX_QTY_PER_LINE} per item`})
                }
                cartData[itemId][size] +=1
            }
            else{
                cartData[itemId][size] = 1
            }
        } else{
            cartData[itemId] = {}
            cartData[itemId][size] = 1
        }

        await userModel.findByIdAndUpdate(userId,{cartData})

        res.json({success:true, message:"Added to cart"})

    } catch (error) {
        console.log(error)
        res.json({success:false,message: error.message})
    }
}

// update user cart
const updateCart = async(req,res) => {
    try{

        const {userId, itemId, size} = req.body;
        const quantity = Number(req.body.quantity);

        if (!isValidCartKey(itemId, size)) {
            return res.json({success:false, message:"Invalid item"})
        }

        if (!Number.isInteger(quantity) || quantity < 0 || quantity > MAX_QTY_PER_LINE) {
            return res.json({success:false, message:`Quantity must be between 0 and ${MAX_QTY_PER_LINE}`})
        }

        const userData = await userModel.findById(userId);
        const cartData = userData.cartData || {};

        // Item not in the saved cart (e.g. stale tab): nothing to update.
        // Previously this crashed with "Cannot set properties of undefined".
        if (!cartData[itemId] || !cartData[itemId][size]) {
            return res.json({success:true, message:"Cart Updated"})
        }

        if (quantity === 0) {
            // The frontend sends 0 when the user removes a line. Delete it
            // instead of saving a useless 0 entry in the database.
            delete cartData[itemId][size]
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId]
            }
        } else {
            cartData[itemId][size] = quantity
        }

        await userModel.findByIdAndUpdate(userId,{cartData})

        res.json({success:true, message:"Cart Updated"})

    } catch (error) {
        console.log(error)
        res.json({success:false,message: error.message})
    }
}

// remove one product+size from the user cart
// (called by ShopContext.removeFromCart -> POST /api/cart/remove)
const removeFromCart = async(req,res) => {
    try{

        const {userId, itemId, size} = req.body;

        if (!isValidCartKey(itemId, size)) {
            return res.json({success:false, message:"Invalid item"})
        }

        const userData = await userModel.findById(userId);
        const cartData = userData.cartData || {};

        // Removing something that's already gone is fine (idempotent).
        if (cartData[itemId]) {
            delete cartData[itemId][size]
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId]
            }
        }

        await userModel.findByIdAndUpdate(userId,{cartData})

        res.json({success:true, message:"Removed from cart"})

    } catch (error) {
        console.log(error)
        res.json({success:false,message: error.message})
    }
}

// get the user cart
const getUserCart = async(req,res) => {

    try{

        const {userId} = req.body;

        const userData = await userModel.findById(userId);
        let cartData = await userData.cartData;

        res.json({success:true, cartData});

    } catch (error) {
        console.log(error)
        res.json({success:false,message: error.message})
    }

}

export {addToCart, updateCart, removeFromCart, getUserCart}
