import { createContext, useEffect, useState } from "react";
//import {products} from "../assets/frontend_assets/assets";
import { toast } from "react-toastify";
import axios from "axios";

export const ShopContext = createContext();

const ShopContextProvider = (props) => {

    const currency = '₹';
    // Fallback only. The real rules are fetched from the backend
    // (GET /api/order/delivery-config) so pricing lives in ONE place:
    // backend/utils/orderPricing.js
    const [deliveryConfig, setDeliveryConfig] = useState({
        STANDARD_FEE: 99,
        EXPRESS_FEE: 199,
        FREE_STANDARD_ABOVE: 999,
    });
    const backendUrl = import.meta.env.VITE_BACKEND_URL;
    const [search, setSearch] = useState('');
    const [showSearch, setShowSearch] = useState(false)
    const [cartItems, setCartItems] = useState({});
    const [products, setProducts] = useState([]);
    const [token, setToken] = useState(localStorage.getItem('token') ?? '');

    // "Please sign in" message. `loginPrompt` is null (hidden) or the reason it is showing
    // ('cart', 'wishlist', 'viewCart', 'profile' ...). See components/LoginPrompt.jsx.
    const [loginPrompt, setLoginPrompt] = useState(null);

    // Returns true when the visitor is signed in. Otherwise shows the sign-in message and returns false.
    const requireLogin = (reason = 'cart') => {
        if (token) return true;
        setLoginPrompt(reason);
        return false;
    };
    const closeLoginPrompt = () => setLoginPrompt(null);

    // Once someone signs in, the message goes away. When they sign out, the bag is emptied too,
    // so a signed-out visitor never sees the previous person's items.
    useEffect(() => {
        if (token) setLoginPrompt(null);
        else setCartItems({});
    }, [token]);


    const addToCart = async (itemId, size) => {

        // Only signed-in customers have a bag
        if (!requireLogin('cart')) return;

        if (!size) {
            toast.error('Select Product Size');
            return;
        }

        let cartData = structuredClone(cartItems);
        if (cartData[itemId]) {
            if (cartData[itemId][size]) {
                cartData[itemId][size] += 1;
            }
            else {
                // FIX: product already in cart but this specific size wasn't yet —
                // previously this case fell through and did nothing.
                cartData[itemId][size] = 1;
            }
        }
        else {
            cartData[itemId] = {};
            cartData[itemId][size] = 1;
        }
        setCartItems(cartData);

        if (token) {
            try {

                await axios.post(backendUrl + '/api/cart/add', { itemId, size }, { headers: { token } })

            } catch (error) {
                console.log(error);
                toast.error(error.message);
            }
        }

    }

    // NEW: update the quantity of a specific product+size in the cart.
    // If quantity is 0 (or less), the size entry is removed entirely
    // instead of being left in the cart showing "0".
    const updateQuantity = async (itemId, size, quantity) => {

        let cartData = structuredClone(cartItems);

        if (!cartData[itemId] || !cartData[itemId][size]) {
            return; // nothing to update
        }

        if (quantity <= 0) {
            delete cartData[itemId][size];
            if (Object.keys(cartData[itemId]).length === 0) {
                delete cartData[itemId];
            }
        } else {
            cartData[itemId][size] = quantity;
        }

        setCartItems(cartData);

        if (token) {
            try {
                await axios.post(backendUrl + '/api/cart/update', { itemId, size, quantity }, { headers: { token } });
            } catch (error) {
                console.log(error);
                toast.error(error.message);
            }
        }
    }

    // NEW: remove a specific product+size from the cart entirely.
    const removeFromCart = async (itemId, size) => {

        let cartData = structuredClone(cartItems);

        if (!cartData[itemId]) return;

        delete cartData[itemId][size];
        if (Object.keys(cartData[itemId]).length === 0) {
            delete cartData[itemId];
        }

        setCartItems(cartData);

        if (token) {
            try {
                await axios.post(backendUrl + '/api/cart/remove', { itemId, size }, { headers: { token } });
            } catch (error) {
                console.log(error);
                toast.error(error.message);
            }
        }
    }

    // ── Load cart from backend (called on mount when token exists) ──
    const getUserCart = async (userToken) => {
        try {
            const response = await axios.post(
                backendUrl + '/api/cart/get',
                {},
                { headers: { token: userToken } }
            );
            if (response.data.success) {
                setCartItems(response.data.cartData);
            }
        } catch (error) {
            console.log(error);
            toast.error(error.message);
        }
    };

    useEffect(() => {
        if (token) {
            getUserCart(token);
        }
    }, [token]);   // runs whenever token changes (login, page load)



    const getCartCount = () => {
        let totalCount = 0;
        for (const items in cartItems) {
            for (const item in cartItems[items]) {
                try {
                    if (cartItems[items][item] > 0) {
                        totalCount += cartItems[items][item];
                    }
                } catch (error) {

                }
            }
        }
        return totalCount;
    }

    const getProductsData = async () => {
        try {

            const response = await axios.get(backendUrl + '/api/product/list/');
            if (response.data.success) {
                setProducts(response.data.products);
            } else {
                toast.error(response.data.message);
            }

        } catch (error) {
            console.log(error);
            toast.error(error.message);
        }
    }

    const getDeliveryConfig = async () => {
        try {
            const response = await axios.get(backendUrl + '/api/order/delivery-config');
            if (response.data.success) {
                setDeliveryConfig(response.data.delivery);
            }
        } catch (error) {
            // Keep the fallback values. The server still calculates the real total.
            console.log(error);
        }
    }

    useEffect(() => {
        getProductsData();
        getDeliveryConfig();
    }, [])


    const value = {
        products, currency, deliveryConfig,
        search, setSearch, showSearch, setShowSearch,
        cartItems, addToCart, setCartItems,
        updateQuantity, removeFromCart,
        getCartCount,
        backendUrl,
        setToken, token,
        loginPrompt, requireLogin, closeLoginPrompt
    }

    return (
        <ShopContext.Provider value={value}>
            {props.children}
        </ShopContext.Provider>
    )
}

export default ShopContextProvider;
