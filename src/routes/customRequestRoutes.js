const express = require('express');
const customRequestController = require('../controllers/customRequestController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadCustomRequestImages } = require('../config/multer');
const {
  createCustomRequestSchema,
  customRequestListQuerySchema,
  customRequestIdParamSchema,
  respondCustomRequestSchema,
} = require('../validators/customRequestValidator');

const router = express.Router();

router.use(authMiddleware);

router.get(
  '/',
  validate(customRequestListQuerySchema),
  customRequestController.getUserCustomRequests
);

router.post(
  '/',
  uploadCustomRequestImages.array('images', 5),
  validate(createCustomRequestSchema),
  customRequestController.createCustomRequest
);

router.get(
  '/:id',
  validate(customRequestIdParamSchema),
  customRequestController.getCustomRequestDetail
);

router.patch(
  '/:id/respond',
  validate(respondCustomRequestSchema),
  customRequestController.respondCustomRequest
);

module.exports = router;
