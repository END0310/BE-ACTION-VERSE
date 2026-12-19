const bcrypt = require('bcrypt');
const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('../utils/helpers');

const updateProfile = async (userId, payload) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new ApiError(404, 'Pengguna tidak ditemukan.');
  }

  const updateData = {};

  if (payload.name !== undefined) {
    updateData.name = payload.name;
  }

  if (payload.email !== undefined && payload.email !== user.email) {
    const emailTaken = await prisma.user.findUnique({
      where: { email: payload.email },
    });
    if (emailTaken && emailTaken.id !== userId) {
      throw new ApiError(409, 'Email tersebut sudah digunakan oleh akun lain.', [
        { field: 'email', message: 'Email sudah terdaftar.' },
      ]);
    }
    updateData.email = payload.email;
  }

  if (payload.phone !== undefined) {
    updateData.phone = payload.phone === '' ? null : payload.phone;
  }

  if (payload.avatar_url !== undefined) {
    updateData.avatar_url = payload.avatar_url;
  }

  const updatedUser = await prisma.user.update({
    where: { id: userId },
    data: updateData,
  });

  return sanitizeUser(updatedUser);
};

const updatePassword = async (userId, { oldPassword, newPassword }) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new ApiError(404, 'Pengguna tidak ditemukan.');
  }

  const isOldPasswordMatch = await bcrypt.compare(oldPassword, user.password_hash);
  if (!isOldPasswordMatch) {
    throw new ApiError(400, 'Password lama tidak sesuai.', [
      { field: 'oldPassword', message: 'Password lama tidak sesuai.' },
    ]);
  }

  const newPasswordHash = await bcrypt.hash(newPassword, 10);

  await prisma.user.update({
    where: { id: userId },
    data: {
      password_hash: newPasswordHash,
    },
  });

  return true;
};

module.exports = {
  updateProfile,
  updatePassword,
};
