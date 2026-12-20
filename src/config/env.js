const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const parseCorsOrigins = (rawOrigin) => {
  if (!rawOrigin || rawOrigin.trim() === '' || rawOrigin.trim() === '*') {
    return '*';
  }
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

const cloudinaryUrl = (process.env.CLOUDINARY_URL || '').trim();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  databaseUrl: process.env.DATABASE_URL || '',
  jwtSecret: process.env.JWT_SECRET || 'actionverse_dev_fallback_secret_change_in_prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  cloudinaryUrl,
  isCloudinaryConfigured: cloudinaryUrl.startsWith('cloudinary://'),
  googleClientId: (process.env.GOOGLE_CLIENT_ID || '').trim(),
  firebaseServiceAccountJson: (process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim(),
  shippingFlatRate: 25000,
  lowStockThreshold: 3,
  allowedPaymentMethods: [
    'COD',
    'QRIS',
    'Transfer Bank BCA',
    'Transfer Bank Mandiri',
    'Transfer Bank BNI',
    'GoPay',
    'DANA',
  ],
};

module.exports = env;
