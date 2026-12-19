// backend/utils/tokens.js
//
// One place that creates and checks login tokens, so every role is handled the same way.
//
//   admin   -> { role: 'admin' }              expires in 12 hours
//   artisan -> { role: 'artisan', id }        expires in 7 days
//   (customer tokens are created in userController and have no "role",
//    so they can never be accepted as admin or artisan)
//
// The old admin token contained  ADMIN_EMAIL + ADMIN_PASSWORD  inside the token.
// A JWT is only encoded, not encrypted, so anyone holding that token could read the
// admin password from it. The new admin token carries only the role.

import jwt from 'jsonwebtoken'

export const signAdminToken = () =>
    jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' })

export const signArtisanToken = (id) =>
    jwt.sign({ role: 'artisan', id: String(id) }, process.env.JWT_SECRET, { expiresIn: '7d' })

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET)
