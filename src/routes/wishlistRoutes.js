const express = require('express');
const wishlistController = require('../controllers/wishlistController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  listWishlistSchema,
  toggleWishlistSchema,
  removeWishlistSchema,
} = require('../validators/wishlistValidator');

const router = express.Router();

router.use(authMiddleware);

router.get('/', validate(listWishlistSchema), wishlistController.getWishlists);
router.post('/', validate(toggleWishlistSchema), wishlistController.addOrToggleWishlist);
router.delete('/:productId', validate(removeWishlistSchema), wishlistController.removeWishlist);

module.exports = router;
