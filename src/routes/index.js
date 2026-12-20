const express = require('express');
const healthController = require('../controllers/healthController');
const authRoutes = require('./authRoutes');
const catalogRoutes = require('./catalogRoutes');
const wishlistRoutes = require('./wishlistRoutes');
const cartRoutes = require('./cartRoutes');
const profileRoutes = require('./profileRoutes');
const addressRoutes = require('./addressRoutes');
const orderRoutes = require('./orderRoutes');
const promotionRoutes = require('./promotionRoutes');
const customRequestRoutes = require('./customRequestRoutes');
const adminRoutes = require('./adminRoutes');

const router = express.Router();

// Health Check
router.get('/health', healthController.checkHealth);

// Auth
router.use('/auth', authRoutes);

// Promo Publik (Guest Mode)
router.use('/promotions', promotionRoutes);

// Katalog Publik (Guest Mode: /categories, /products, /products/:id)
router.use('/', catalogRoutes);

// Modul Pelanggan & Akun Terautentikasi
router.use('/wishlists', wishlistRoutes);
router.use('/cart', cartRoutes);
router.use('/profile', profileRoutes);
router.use('/addresses', addressRoutes);
router.use('/orders', orderRoutes);
router.use('/custom-requests', customRequestRoutes);

// Modul Admin Panel (RBAC Role: ADMIN)
router.use('/admin', adminRoutes);

module.exports = router;
