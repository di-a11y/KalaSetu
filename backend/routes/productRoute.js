import express from "express";
import { addProduct, listProducts, listMyProducts, removeProduct, updateProduct, singleProduct } from "../controllers/productController.js";
import { uploadProductImages } from "../middleware/imageUpload.js";
import { sellerAuth } from "../middleware/artisanAuth.js";

const productRouter = express.Router();

// sellerAuth = admin OR artisan. It runs BEFORE the upload so strangers can't upload files.
productRouter.post("/add", sellerAuth, uploadProductImages, addProduct);
productRouter.post("/update", sellerAuth, updateProduct);
productRouter.post("/remove", sellerAuth, removeProduct);
productRouter.get("/mine", sellerAuth, listMyProducts);

// public
productRouter.post("/single", singleProduct);
productRouter.get("/list", listProducts);

export default productRouter;
