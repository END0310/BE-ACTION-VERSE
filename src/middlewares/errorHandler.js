const multer = require('multer');
const { ZodError } = require('zod');
const ApiError = require('../utils/ApiError');
const { sendError } = require('../utils/responseFormatter');
const env = require('../config/env');

const notFoundHandler = (req, _res, next) => {
  next(new ApiError(404, `Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`));
};

const errorHandler = (err, _req, res, _next) => {
  // 1. Custom ApiError
  if (err instanceof ApiError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
    });
  }

  // 2. Zod Validation Error
  if (err instanceof ZodError) {
    const formatted = err.issues.map((issue) => ({
      field: issue.path.join('.') || 'input',
      message: issue.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: formatted[0]?.message || 'Validasi input gagal.',
      errors: formatted,
    });
  }

  // 3. Multer File Upload Errors
  if (err instanceof multer.MulterError) {
    let message = `Kesalahan upload file: ${err.message}`;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Ukuran file terlalu besar. Maksimal ukuran file adalah 1MB per foto.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Jumlah atau nama field file upload tidak sesuai.';
    }
    return sendError(res, {
      statusCode: 400,
      message,
      errors: [{ field: err.field || 'file', message }],
    });
  }

  // 4. Malformed JSON Body
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Format JSON pada request body tidak valid.',
      errors: [],
    });
  }

  // 5. Prisma Known Request Errors
  if (err && err.code) {
    if (err.code === 'P2002') {
      const target = Array.isArray(err.meta?.target)
        ? err.meta.target.join(', ')
        : err.meta?.target || 'data';
      return sendError(res, {
        statusCode: 409,
        message: `Data sudah terdaftar (duplikasi pada ${target}).`,
        errors: [{ field: String(target), message: 'Nilai harus unik.' }],
      });
    }

    if (err.code === 'P2025') {
      return sendError(res, {
        statusCode: 404,
        message: 'Data yang diminta tidak ditemukan.',
        errors: [],
      });
    }

    if (err.code === 'P2003') {
      return sendError(res, {
        statusCode: 400,
        message: 'Operasi ditolak karena referensi relasi data tidak valid atau masih terpakai.',
        errors: [],
      });
    }
  }

  // 6. JWT Fallback Errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, {
      statusCode: 401,
      message: 'Token autentikasi tidak valid atau telah kedaluwarsa.',
      errors: [],
    });
  }

  // 7. Unhandled Internal Error
  if (env.nodeEnv !== 'test') {
    console.error('[Unhandled Error]', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: 'Terjadi kesalahan internal pada server.',
    errors:
      env.nodeEnv === 'development' && err.message
        ? [{ message: err.message }]
        : [],
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
