const express = require('express');
const catalogController = require('../controllers/catalogController');
const validate = require('../middlewares/validateMiddleware');
const {
  listProductsSchema,
  productDetailParamSchema,
} = require('../validators/catalogValidator');

const router = express.Router();

// Guest Mode (Publik - tanpa login)
router.get('/categories', catalogController.getCategories);
router.get('/products', validate(listProductsSchema), catalogController.getProducts);
router.get('/products/:id', validate(productDetailParamSchema), catalogController.getProductDetail);

module.exports = router;
