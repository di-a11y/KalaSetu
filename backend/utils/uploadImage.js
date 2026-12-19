// backend/utils/uploadImage.js
import { v2 as cloudinary } from 'cloudinary'

// Uploads one multer file to Cloudinary and returns its https URL.
// (The temporary file on disk is deleted by middleware/imageUpload.js after the response.)
export const uploadToCloudinary = async (file, folder) => {
    const result = await cloudinary.uploader.upload(file.path, { resource_type: 'image', folder })
    return result.secure_url
}
