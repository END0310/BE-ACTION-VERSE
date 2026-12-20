const express = require('express');
const adminController = require('../controllers/adminController');
const promotionController = require('../controllers/promotionController');
const customRequestController = require('../controllers/customRequestController');
const authMiddleware = require('../middlewares/authMiddleware');
const { requireAdmin } = require('../middlewares/roleMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  uploadProductImages,
  uploadCategoryImage,
  uploadPromotionImage,
} = require('../config/multer');
const {
  createPromotionSchema,
  updatePromotionSchema,
  promotionIdParamSchema,
} = require('../validators/promotionValidator');
const {
  customRequestListQuerySchema,
  adminUpdateCustomRequestSchema,
} = require('../validators/customRequestValidator');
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

// Manajemen Promo & Banner Dinamis (F-02)
router.get('/promotions', promotionController.getAdminPromotions);
router.post(
  '/promotions',
  uploadPromotionImage.single('image'),
  validate(createPromotionSchema),
  promotionController.createPromotion
);
router.put(
  '/promotions/:id',
  uploadPromotionImage.single('image'),
  validate(updatePromotionSchema),
  promotionController.updatePromotion
);
router.post(
  '/promotions/:id/push',
  validate(promotionIdParamSchema),
  promotionController.pushPromotion
);
router.delete(
  '/promotions/:id',
  validate(promotionIdParamSchema),
  promotionController.deletePromotion
);

// Manajemen Request Custom Action Figure (F-03)
router.get(
  '/custom-requests',
  validate(customRequestListQuerySchema),
  customRequestController.getAdminCustomRequests
);
router.patch(
  '/custom-requests/:id',
  validate(adminUpdateCustomRequestSchema),
  customRequestController.adminUpdateCustomRequest
);

module.exports = router;
