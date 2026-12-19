const prisma = require('../config/prisma');
const env = require('../config/env');
const { sendSuccess, sendError } = require('../utils/responseFormatter');

const checkHealth = async (_req, res) => {
  const baseInfo = {
    service: 'actionverse-be',
    version: '1.0.0',
    environment: env.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    mediaStorage: env.isCloudinaryConfigured ? 'cloudinary' : 'local_static_uploads',
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    return sendSuccess(res, {
      statusCode: 200,
      message: 'ActionVerse API dan koneksi database berjalan normal.',
      data: {
        ...baseInfo,
        database: 'connected',
      },
    });
  } catch (error) {
    return sendError(res, {
      statusCode: 503,
      message: 'API berjalan, namun koneksi ke database MySQL gagal.',
      errors: [
        {
          field: 'database',
          message: error.message || 'Database connection failed',
        },
      ],
    });
  }
};

module.exports = {
  checkHealth,
};
