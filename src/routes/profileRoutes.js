const express = require('express');
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middlewares/authMiddleware');
const validate = require('../middlewares/validateMiddleware');
const { uploadAvatarImage } = require('../config/multer');
const { updateProfileSchema, changePasswordSchema } = require('../validators/profileValidator');

const router = express.Router();

router.use(authMiddleware);

router.put(
  '/',
  uploadAvatarImage.single('avatar'),
  validate(updateProfileSchema),
  profileController.updateProfile
);

router.put('/password', validate(changePasswordSchema), profileController.changePassword);

module.exports = router;
