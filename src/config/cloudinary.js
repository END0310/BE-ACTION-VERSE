const fs = require('fs');
const cloudinary = require('cloudinary').v2;
const env = require('./env');

if (env.isCloudinaryConfigured) {
  // Cloudinary SDK otomatis membaca process.env.CLOUDINARY_URL, pastikan secure HTTPS aktif
  cloudinary.config({ secure: true });
}

const removeLocalFileSafely = async (filePath) => {
  if (!filePath) return;
  try {
    await fs.promises.unlink(filePath);
  } catch (_err) {
    // Abaikan jika file sudah terhapus
  }
};

const buildLocalStaticUrl = (req, subfolder, filename) => {
  const protocol = req.protocol || 'http';
  const host = req.get ? req.get('host') : `localhost:${env.port}`;
  return `${protocol}://${host}/uploads/${subfolder}/${filename}`;
};

/**
 * Mengunggah file dari Multer ke Cloudinary jika CLOUDINARY_URL tersedia.
 * Jika CLOUDINARY_URL kosong (atau belum dikonfigurasi), otomatis menggunakan
 * fallback penyimpanan lokal /uploads yang di-serve secara static oleh Express.
 */
const resolveUploadedFileUrl = async (req, file, subfolder = 'products') => {
  if (!file) return null;

  if (env.isCloudinaryConfigured) {
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: `actionverse/${subfolder}`,
        resource_type: 'image',
      });
      await removeLocalFileSafely(file.path);
      return result.secure_url;
    } catch (error) {
      await removeLocalFileSafely(file.path);
      throw error;
    }
  }

  return buildLocalStaticUrl(req, subfolder, file.filename);
};

module.exports = {
  cloudinary,
  isCloudinaryConfigured: env.isCloudinaryConfigured,
  resolveUploadedFileUrl,
  removeLocalFileSafely,
};
