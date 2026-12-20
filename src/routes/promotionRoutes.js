const express = require('express');
const promotionController = require('../controllers/promotionController');

const router = express.Router();

// Endpoint Publik (Guest Mode diperbolehkan)
router.get('/', promotionController.getPublicPromotions);

module.exports = router;
