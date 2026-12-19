const addressService = require('../services/addressService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await addressService.listUserAddresses(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar alamat pengiriman.',
    data: addresses,
  });
});

const createAddress = asyncHandler(async (req, res) => {
  const address = await addressService.createAddress(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Alamat pengiriman baru berhasil ditambahkan.',
    data: address,
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  const address = await addressService.updateAddress(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Alamat pengiriman berhasil diperbarui.',
    data: address,
  });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const result = await addressService.deleteAddress(req.user.id, req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Alamat pengiriman berhasil dihapus.',
    data: result,
  });
});

module.exports = {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
