const { z } = require('zod');
const { emptyToUndefined } = require('../utils/helpers');

const updateProfileSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      name: emptyToUndefined(raw.name),
      email: emptyToUndefined(raw.email),
      phone: raw.phone,
      avatar_url: emptyToUndefined(
        raw.avatar_url ?? raw.avatarUrl ?? (typeof raw.avatar === 'string' ? raw.avatar : undefined)
      ),
    }),
    z.object({
      name: z
        .string()
        .trim()
        .min(2, 'Nama minimal 2 karakter.')
        .max(100, 'Nama maksimal 100 karakter.')
        .optional(),
      email: z
        .string()
        .trim()
        .toLowerCase()
        .email('Format email tidak valid.')
        .optional(),
      phone: z
        .string()
        .trim()
        .max(20, 'Nomor telepon maksimal 20 karakter.')
        .optional()
        .nullable(),
      avatar_url: z
        .string()
        .trim()
        .url('Format URL avatar tidak valid.')
        .optional()
        .nullable(),
    })
  ),
};

const changePasswordSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      oldPassword: raw.oldPassword ?? raw.old_password,
      newPassword: raw.newPassword ?? raw.new_password,
    }),
    z.object({
      oldPassword: z
        .string({ required_error: 'Password lama wajib diisi.' })
        .min(1, 'Password lama wajib diisi.'),
      newPassword: z
        .string({ required_error: 'Password baru wajib diisi.' })
        .min(8, 'Password baru minimal 8 karakter.'),
    })
  ),
};

const fcmTokenSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      fcmToken: raw.fcmToken ?? raw.fcm_token ?? null,
    }),
    z.object({
      fcmToken: z
        .string()
        .trim()
        .max(500, 'FCM token terlalu panjang.')
        .nullable()
        .optional(),
    })
  ),
};

module.exports = {
  updateProfileSchema,
  changePasswordSchema,
  fcmTokenSchema,
};
