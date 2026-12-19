// backend/middleware/imageUpload.js
//
// Image uploads with safety limits:
//  - only JPG / PNG / WEBP, max 5 MB each, max 4 files
//  - unique temp file names (the old setup kept the original file name, so two users
//    uploading "photo.jpg" could overwrite each other)
//  - temp files are deleted after the response is sent
//  - upload errors come back as JSON instead of a raw HTML error page

import multer from 'multer'
import path from 'path'
import fs from 'fs'

const upload = multer({
    storage: multer.diskStorage({
        filename: (req, file, cb) =>
            cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: 5 * 1024 * 1024, files: 4 },
    fileFilter: (req, file, cb) =>
        ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
            ? cb(null, true)
            : cb(new Error('Only JPG, PNG or WEBP images are allowed')),
})

const wrap = (handler) => (req, res, next) =>
    handler(req, res, (err) => {
        if (err) {
            return res.json({
                success: false,
                message: err.code === 'LIMIT_FILE_SIZE' ? 'Image too large (max 5 MB each)' : err.message,
            })
        }
        res.on('finish', () => {
            const files = [...(req.file ? [req.file] : []), ...Object.values(req.files || {}).flat()]
            files.forEach((f) => fs.unlink(f.path, () => {}))
        })
        next()
    })

export const uploadPhoto = wrap(upload.single('photo'))

export const uploadProductImages = wrap(
    upload.fields([
        { name: 'image1', maxCount: 1 },
        { name: 'image2', maxCount: 1 },
        { name: 'image3', maxCount: 1 },
        { name: 'image4', maxCount: 1 },
    ])
)
