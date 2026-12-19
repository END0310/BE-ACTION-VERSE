const wishlistService = require('../services/wishlistService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getWishlists = asyncHandler(async (req, res) => {
  const wishlists = await wishlistService.getUserWishlists(req.user.id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar wishlist.',
    data: wishlists,
  });
});

const addOrToggleWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.addOrToggleWishlist(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: result.statusCode,
    message: result.message,
    data: result.data,
  });
});

const removeWishlist = asyncHandler(async (req, res) => {
  const result = await wishlistService.removeFromWishlist(req.user.id, req.params.productId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Produk berhasil dihapus dari wishlist.',
    data: result,
  });
});

module.exports = {
  getWishlists,
  addOrToggleWishlist,
  removeWishlist,
};
