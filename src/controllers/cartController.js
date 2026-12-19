const cartService = require('../services/cartService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getUserCart(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil isi keranjang belanja.',
    data: cart,
  });
});

const addToCart = asyncHandler(async (req, res) => {
  const cart = await cartService.addItemToCart(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Produk berhasil ditambahkan ke keranjang.',
    data: cart,
  });
});

const updateCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateCartItemQuantity(
    req.user.id,
    req.params.itemId,
    req.body.quantity
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kuantitas item keranjang berhasil diperbarui.',
    data: cart,
  });
});

const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeCartItem(req.user.id, req.params.itemId);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Item berhasil dihapus dari keranjang.',
    data: cart,
  });
});

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
};
