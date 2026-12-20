const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerCustomer(req.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Registrasi akun pelanggan berhasil.',
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login berhasil.',
    data: result,
  });
});

const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogle(req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Login dengan Google berhasil.',
    data: result,
  });
});

const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logout berhasil. Silakan hapus token pada perangkat klien.',
    data: {
      loggedOutAt: new Date().toISOString(),
    },
  });
});

const me = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Berhasil mengambil profil pengguna aktif.',
    data: user,
  });
});

module.exports = {
  register,
  login,
  googleLogin,
  logout,
  me,
};
