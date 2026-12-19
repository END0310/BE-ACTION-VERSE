const orderService = require('../services/orderService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const checkout = asyncHandler(async (req, res) => {
  const order = await orderService.checkoutOrder(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Checkout berhasil. Pesanan Anda telah dibuat.',
    data: order,
  });
});

const getOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await orderService.listCustomerOrders(req.user.id, req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil riwayat pesanan.',
    data: items,
    meta,
  });
});

const getOrderDetail = asyncHandler(async (req, res) => {
  const order = await orderService.getCustomerOrderDetail(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil detail pesanan.',
    data: order,
  });
});

const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelCustomerOrder(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Pesanan berhasil dibatalkan dan stok produk telah dikembalikan.',
    data: order,
  });
});

module.exports = {
  checkout,
  getOrders,
  getOrderDetail,
  cancelOrder,
};
