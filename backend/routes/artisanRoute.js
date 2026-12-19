import express from 'express'
import {
    registerArtisan, loginArtisan, getMyProfile, updateMyProfile,
    listPublicArtisans, getPublicArtisan, listArtisansAdmin, setArtisanStatus,
} from '../controllers/artisanController.js'
import { artisanAuth } from '../middleware/artisanAuth.js'
import adminAuth from '../middleware/adminAuth.js'
import { uploadPhoto } from '../middleware/imageUpload.js'

const artisanRouter = express.Router()

// public
artisanRouter.post('/register', uploadPhoto, registerArtisan)
artisanRouter.post('/login', loginArtisan)
artisanRouter.get('/list', listPublicArtisans)

// artisan (logged in)
artisanRouter.get('/me', artisanAuth, getMyProfile)
artisanRouter.post('/me/update', artisanAuth, uploadPhoto, updateMyProfile)

// admin
artisanRouter.get('/admin/list', adminAuth, listArtisansAdmin)
artisanRouter.post('/admin/status', adminAuth, setArtisanStatus)

// public profile — keep LAST so "/list", "/me" and "/admin/..." match first
artisanRouter.get('/:id', getPublicArtisan)

export default artisanRouter
