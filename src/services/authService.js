const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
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

const loginWithGoogle = async ({ idToken }) => {
  if (!env.googleClientId) {
    throw new ApiError(
      503,
      'Login Google belum dikonfigurasi di server (GOOGLE_CLIENT_ID belum diisi).'
    );
  }

  const googleClient = new OAuth2Client(env.googleClientId);
  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch (_err) {
    throw new ApiError(401, 'Token Google tidak valid atau telah kedaluwarsa.');
  }

  if (!payload || !payload.email) {
    throw new ApiError(400, 'Akun Google tidak menyertakan alamat email.');
  }

  if (payload.email_verified === false) {
    throw new ApiError(401, 'Email akun Google belum terverifikasi.');
  }

  const normalizedEmail = payload.email.trim().toLowerCase();
  let user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    const randomPasswordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
    user = await prisma.user.create({
      data: {
        name: payload.name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        password_hash: randomPasswordHash,
        avatar_url: payload.picture || null,
        role: 'CUSTOMER',
      },
    });
  } else if (!user.avatar_url && payload.picture) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { avatar_url: payload.picture },
    });
  }

  const safeUser = sanitizeUser(user);
  const token = signToken(safeUser);

  return {
    token,
    user: safeUser,
  };
};

module.exports = {
  registerCustomer,
  loginUser,
  loginWithGoogle,
  getCurrentUser,
};
