const jwt = require('jsonwebtoken');
const env = require('../config/env');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('../utils/helpers');

const authMiddleware = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(
      401,
      'Autentikasi diperlukan. Sertakan header Authorization: Bearer <jwt_token>.'
    );
  }

  const token = authHeader.split(' ')[1];
  if (!token) {
    throw new ApiError(401, 'Token autentikasi tidak ditemukan.');
  }

  let decoded;
  try {
    decoded = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Sesi telah berakhir (token kedaluwarsa). Silakan login kembali.');
    }
    throw new ApiError(401, 'Token autentikasi tidak valid.');
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.id },
  });

  if (!user) {
    throw new ApiError(401, 'Akun pengguna tidak ditemukan atau sudah tidak aktif.');
  }

  req.user = sanitizeUser(user);
  next();
});

module.exports = authMiddleware;
