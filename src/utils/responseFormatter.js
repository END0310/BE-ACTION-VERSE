const sendSuccess = (
  res,
  { statusCode = 200, message = 'Operasi berhasil', data = {}, meta = null }
) => {
  const payload = {
    success: true,
    message,
    data,
  };

  if (meta !== null && meta !== undefined) {
    payload.meta = meta;
  }

  return res.status(statusCode).json(payload);
};

const sendError = (
  res,
  { statusCode = 500, message = 'Terjadi kesalahan pada server', errors = [] }
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors: Array.isArray(errors) ? errors : [],
  });
};

const buildPaginationMeta = (page, limit, totalItems) => {
  const safePage = Number(page) || 1;
  const safeLimit = Number(limit) || 12;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / safeLimit);

  return {
    page: safePage,
    limit: safeLimit,
    totalItems,
    totalPages,
  };
};

module.exports = {
  sendSuccess,
  sendError,
  buildPaginationMeta,
};
