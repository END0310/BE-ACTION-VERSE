const express = require('express');
const orderController = require('../controllers/orderController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  checkoutSchema,
  listOrdersSchema,
  orderIdParamSchema,
} = require('../validators/orderValidator');

const router = express.Router();

router.use(authMiddleware);

router.post('/checkout', validate(checkoutSchema), orderController.checkout);
router.get('/', validate(listOrdersSchema), orderController.getOrders);
router.get('/:id', validate(orderIdParamSchema), orderController.getOrderDetail);
router.patch('/:id/cancel', validate(orderIdParamSchema), orderController.cancelOrder);

module.exports = router;
