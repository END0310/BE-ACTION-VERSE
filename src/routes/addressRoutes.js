const express = require('express');
const addressController = require('../controllers/addressController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const {
  createAddressSchema,
  updateAddressSchema,
  deleteAddressSchema,
} = require('../validators/addressValidator');

const router = express.Router();

router.use(authMiddleware);

router.get('/', addressController.getAddresses);
router.post('/', validate(createAddressSchema), addressController.createAddress);
router.put('/:id', validate(updateAddressSchema), addressController.updateAddress);
router.delete('/:id', validate(deleteAddressSchema), addressController.deleteAddress);

module.exports = router;
