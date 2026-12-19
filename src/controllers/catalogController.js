const catalogService = require('../services/catalogService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getCategories = asyncHandler(async (_req, res) => {
  const categories = await catalogService.listCategories();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar kategori.',
    data: categories,
  });
});

const getProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await catalogService.listPublicProducts(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar produk.',
    data: items,
    meta,
  });
});

const getProductDetail = asyncHandler(async (req, res) => {
  const product = await catalogService.getPublicProductDetail(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil detail produk.',
    data: product,
  });
});

module.exports = {
  getCategories,
  getProducts,
  getProductDetail,
};
