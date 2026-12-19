const profileService = require('../services/profileService');
const { resolveUploadedFileUrl } = require('../config/cloudinary');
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

module.exports = {
  updateProfile,
  changePassword,
};
