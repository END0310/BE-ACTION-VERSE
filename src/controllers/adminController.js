const adminService = require('../services/adminService');
const { resolveUploadedFileUrl } = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const extractUploadedProductImages = async (req) => {
  const files = [];
  if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files && typeof req.files === 'object') {
    if (Array.isArray(req.files.images)) files.push(...req.files.images);
    if (Array.isArray(req.files.image)) files.push(...req.files.image);
  } else if (req.file) {
    files.push(req.file);
  }

  const urls = [];
  for (const file of files) {
    const url = await resolveUploadedFileUrl(req, file, 'products');
    if (url) urls.push(url);
  }
  return urls;
};

const getDashboard = asyncHandler(async (_req, res) => {
  const stats = await adminService.getDashboardStats();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil statistik Dashboard Admin.',
    data: stats,
  });
});

const getProducts = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listAdminProducts(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar inventaris produk.',
    data: items,
    meta,
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const uploadedUrls = await extractUploadedProductImages(req);
  const product = await adminService.createAdminProduct(req.body, uploadedUrls);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Produk baru berhasil ditambahkan.',
    data: product,
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const uploadedUrls = await extractUploadedProductImages(req);
  const product = await adminService.updateAdminProduct(req.params.id, req.body, uploadedUrls);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Data produk berhasil diperbarui.',
    data: product,
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const product = await adminService.softDeleteAdminProduct(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Produk berhasil dinonaktifkan (soft-delete).',
    data: product,
  });
});

const createCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (req.file) {
    payload.image_url = await resolveUploadedFileUrl(req, req.file, 'categories');
  }
  const category = await adminService.createAdminCategory(payload);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Kategori baru berhasil ditambahkan.',
    data: category,
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const payload = { ...req.body };
  if (req.file) {
    payload.image_url = await resolveUploadedFileUrl(req, req.file, 'categories');
  }
  const category = await adminService.updateAdminCategory(req.params.id, payload);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kategori berhasil diperbarui.',
    data: category,
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const result = await adminService.deleteAdminCategory(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kategori berhasil dihapus.',
    data: result,
  });
});

const getOrders = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listAdminOrders(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar pesanan pelanggan.',
    data: items,
    meta,
  });
});

const getOrderDetail = asyncHandler(async (req, res) => {
  const order = await adminService.getAdminOrderDetail(req.params.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil detail pesanan.',
    data: order,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await adminService.updateAdminOrderStatus(req.params.id, req.body.status);
  const message =
    req.body.status === 'CANCELLED'
      ? 'Pesanan dibatalkan oleh Admin dan stok varian telah dikembalikan.'
      : `Status pesanan berhasil diperbarui menjadi ${req.body.status}.`;

  return sendSuccess(res, {
    statusCode: 200,
    message,
    data: order,
  });
});

const getCustomers = asyncHandler(async (req, res) => {
  const { items, meta } = await adminService.listAdminCustomers(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil daftar pelanggan.',
    data: items,
    meta,
  });
});

module.exports = {
  getDashboard,
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  createCategory,
  updateCategory,
  deleteCategory,
  getOrders,
  getOrderDetail,
  updateOrderStatus,
  getCustomers,
};
