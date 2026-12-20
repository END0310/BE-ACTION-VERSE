const fs = require('fs');
const path = require('path');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

const ensureDirectoryExists = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

ensureDirectoryExists(UPLOADS_ROOT);
ensureDirectoryExists(path.join(UPLOADS_ROOT, 'products'));
ensureDirectoryExists(path.join(UPLOADS_ROOT, 'avatars'));
ensureDirectoryExists(path.join(UPLOADS_ROOT, 'categories'));
ensureDirectoryExists(path.join(UPLOADS_ROOT, 'promotions'));
ensureDirectoryExists(path.join(UPLOADS_ROOT, 'custom-requests'));

const STRICT_IMAGE_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const createUploader = (
  subfolder = 'products',
  { maxSizeMB = 1, allowedMimes = ALLOWED_MIME_TYPES } = {}
) => {
  const destinationDir = path.join(UPLOADS_ROOT, subfolder);
  ensureDirectoryExists(destinationDir);

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      ensureDirectoryExists(destinationDir);
      cb(null, destinationDir);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(ext) ? ext : '.jpg';
      const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`;
      cb(null, uniqueName);
    },
  });

  const fileFilter = (_req, file, cb) => {
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new ApiError(
          400,
          'Format file tidak didukung. Gunakan gambar berformat JPG, PNG, atau WEBP.'
        ),
        false
      );
    }
  };

  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: maxSizeMB * 1024 * 1024,
    },
  });
};

const uploadProductImages = createUploader('products', { maxSizeMB: 1 });
const uploadAvatarImage = createUploader('avatars', {
  maxSizeMB: 1,
  allowedMimes: STRICT_IMAGE_MIME_TYPES,
});
const uploadCategoryImage = createUploader('categories', { maxSizeMB: 1 });
const uploadPromotionImage = createUploader('promotions', {
  maxSizeMB: 1,
  allowedMimes: STRICT_IMAGE_MIME_TYPES,
});
const uploadCustomRequestImages = createUploader('custom-requests', {
  maxSizeMB: 1,
  allowedMimes: STRICT_IMAGE_MIME_TYPES,
});

module.exports = {
  UPLOADS_ROOT,
  createUploader,
  uploadProductImages,
  uploadAvatarImage,
  uploadCategoryImage,
  uploadPromotionImage,
  uploadCustomRequestImages,
};
