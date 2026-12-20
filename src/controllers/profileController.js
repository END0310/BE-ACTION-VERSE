const profileService = require('../services/profileService');
const { resolveUploadedFileUrl } = require('../config/cloudinary');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const updateProfile = asyncHandler(async (req, res) => {
  const payload = { ...req.body };

  if (req.file) {
    payload.avatar_url = await resolveUploadedFileUrl(req, req.file, 'avatars');
  }

  const updatedUser = await profileService.updateProfile(req.user.id, payload);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profil berhasil diperbarui.',
    data: updatedUser,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  await profileService.updatePassword(req.user.id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Kata sandi berhasil diperbarui.',
    data: {},
  });
});

const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'File foto profil (field: avatar) wajib diunggah.');
  }

  const avatarUrl = await resolveUploadedFileUrl(req, req.file, 'avatars');
  const result = await profileService.updateAvatar(req.user.id, avatarUrl);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Foto profil berhasil diperbarui.',
    data: result,
  });
});

const deleteAvatar = asyncHandler(async (req, res) => {
  const result = await profileService.deleteAvatar(req.user.id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Foto profil berhasil dihapus.',
    data: result,
  });
});

const updateFcmToken = asyncHandler(async (req, res) => {
  const result = await profileService.updateFcmToken(req.user.id, req.body.fcmToken);
  return sendSuccess(res, {
    statusCode: 200,
    message: result.registered
      ? 'FCM token perangkat berhasil disimpan.'
      : 'FCM token perangkat berhasil dihapus.',
    data: result,
  });
});

module.exports = {
  updateProfile,
  changePassword,
  uploadAvatar,
  deleteAvatar,
  updateFcmToken,
};
