const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('../utils/helpers');

const signToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
};

const registerCustomer = async ({ name, email, password, phone }) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ApiError(409, 'Email sudah terdaftar. Silakan gunakan email lain atau login.', [
      { field: 'email', message: 'Email sudah digunakan.' },
    ]);
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      name,
      email,
      password_hash: passwordHash,
      phone: phone || null,
      role: 'CUSTOMER', // Aturan bisnis: Register hanya membuat role CUSTOMER
    },
  });

  const safeUser = sanitizeUser(user);
  const token = signToken(safeUser);

  return {
    token,
    user: safeUser,
  };
};

const loginUser = async ({ email, password }) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw new ApiError(401, 'Email atau password salah.');
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Email atau password salah.');
  }

  const safeUser = sanitizeUser(user);
  const token = signToken(safeUser);

  return {
    token,
    user: safeUser,
  };
};

const getCurrentUser = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new ApiError(404, 'Pengguna tidak ditemukan.');
  }

  return sanitizeUser(user);
};

module.exports = {
  registerCustomer,
  loginUser,
  getCurrentUser,
};
