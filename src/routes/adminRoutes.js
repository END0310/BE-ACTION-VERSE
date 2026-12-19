const express = require('express');
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requireAdmin } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadProductImages, uploadCategoryImage } = require('../config/multer');
const {
  adminProductsQuerySchema,
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
  adminOrdersQuerySchema,
  updateOrderStatusSchema,
  adminCustomersQuerySchema,
} = require('../validators/adminValidator');

const router = express.Router();

// Semua endpoint /api/v1/admin/* wajib login dan memiliki role ADMIN (403 Forbidden jika non-ADMIN)
router.use(authMiddleware, requireAdmin);

// Dashboard Analitik
router.get('/dashboard', adminController.getDashboard);

// Manajemen Produk (Stocks)
const acceptProductUploads = uploadProductImages.fields([
  { name: 'images', maxCount: 5 },
  { name: 'image', maxCount: 5 },
]);

router.get('/products', validate(adminProductsQuerySchema), adminController.getProducts);
router.post(
  '/products',
  acceptProductUploads,
  validate(createProductSchema),
  adminController.createProduct
);
router.put(
  '/products/:id',
  acceptProductUploads,
  validate(updateProductSchema),
  adminController.updateProduct
);
router.delete('/products/:id', validate(productIdParamSchema), adminController.deleteProduct);

// Manajemen Kategori
router.post(
  '/categories',
  uploadCategoryImage.single('image'),
  validate(createCategorySchema),
  adminController.createCategory
);
router.put(
  '/categories/:id',
  uploadCategoryImage.single('image'),
  validate(updateCategorySchema),
  adminController.updateCategory
);
router.delete(
  '/categories/:id',
  validate(categoryIdParamSchema),
  adminController.deleteCategory
);

// Manajemen Pesanan (Orders)
router.get('/orders', validate(adminOrdersQuerySchema), adminController.getOrders);
router.get('/orders/:id', adminController.getOrderDetail);
router.patch(
  '/orders/:id/status',
  validate(updateOrderStatusSchema),
  adminController.updateOrderStatus
);

// Manajemen Pelanggan (Customers)
router.get('/customers', validate(adminCustomersQuerySchema), adminController.getCustomers);

module.exports = router;
