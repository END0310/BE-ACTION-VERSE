const ApiError = require('../utils/ApiError');

const authorizeRoles = (...allowedRoles) => {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Autentikasi diperlukan.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(
          403,
          `Akses ditolak. Endpoint ini hanya dapat diakses oleh role: ${allowedRoles.join(', ')}.`
        )
      );
    }

    return next();
  };
};

const requireAdmin = authorizeRoles('ADMIN');
const requireCustomer = authorizeRoles('CUSTOMER');

module.exports = {
  authorizeRoles,
  requireAdmin,
  requireCustomer,
};
