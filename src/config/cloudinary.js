const fs = require('fs');
const path = require('path');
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

const extractCloudinaryPublicId = (url) => {
  if (!url || !url.includes('res.cloudinary.com')) return null;
  try {
    const parsed = new URL(url);
    const parts = parsed.pathname.split('/upload/');
    if (parts.length < 2) return null;
    const afterUpload = parts[1].replace(/^v\d+\//, '');
    return afterUpload.replace(/\.[^/.]+$/, '');
  } catch (_err) {
    return null;
  }
};

/**
 * Menghapus file yang sebelumnya diunggah ke Cloudinary atau fallback lokal /uploads.
 * Tidak melempar error jika file eksternal atau sudah terhapus.
 */
const deleteUploadedFile = async (fileUrl) => {
  if (!fileUrl || typeof fileUrl !== 'string') return;

  if (env.isCloudinaryConfigured && fileUrl.includes('res.cloudinary.com')) {
    const publicId = extractCloudinaryPublicId(fileUrl);
    if (publicId) {
      try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
      } catch (_err) {
        // Abaikan error hapus file lama di Cloudinary
      }
    }
    return;
  }

  const uploadsMarker = '/uploads/';
  const idx = fileUrl.indexOf(uploadsMarker);
  if (idx !== -1) {
    const relativePath = fileUrl.slice(idx + uploadsMarker.length);
    const fullPath = path.resolve(process.cwd(), 'uploads', relativePath);
    if (fullPath.startsWith(path.resolve(process.cwd(), 'uploads'))) {
      await removeLocalFileSafely(fullPath);
    }
  }
};

const buildLocalStaticUrl = (req, subfolder, filename) => {
  const protocol = req.headers?.['x-forwarded-proto']?.split(',')[0]?.trim() || req.protocol || 'http';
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
  deleteUploadedFile,
};
