const express = require('express');
const cartController = require('../controllers/cartController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  addToCartSchema,
  updateCartItemSchema,
  removeCartItemSchema,
} = require('../validators/cartValidator');

const router = express.Router();

router.use(authMiddleware);

router.get('/', cartController.getCart);
router.post('/', validate(addToCartSchema), cartController.addToCart);
router.patch('/:itemId', validate(updateCartItemSchema), cartController.updateCartItem);
router.delete('/:itemId', validate(removeCartItemSchema), cartController.removeCartItem);

module.exports = router;
