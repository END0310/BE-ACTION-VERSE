const { z } = require('zod');

const registerSchema = {
  body: z.object({
    name: z
      .string({ required_error: 'Nama wajib diisi.' })
      .trim()
      .min(2, 'Nama minimal 2 karakter.')
      .max(100, 'Nama maksimal 100 karakter.'),
    email: z
      .string({ required_error: 'Email wajib diisi.' })
      .trim()
      .toLowerCase()
      .email('Format email tidak valid.'),
    password: z
      .string({ required_error: 'Password wajib diisi.' })
      .min(8, 'Password minimal 8 karakter.'),
    phone: z
      .string()
      .trim()
      .min(8, 'Nomor telepon minimal 8 digit.')
      .max(20, 'Nomor telepon maksimal 20 digit.')
      .optional()
      .nullable(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z
      .string({ required_error: 'Email wajib diisi.' })
      .trim()
      .toLowerCase()
      .email('Format email tidak valid.'),
    password: z
      .string({ required_error: 'Password wajib diisi.' })
      .min(1, 'Password wajib diisi.'),
  }),
};

const googleLoginSchema = {
  body: z.object({
    idToken: z
      .string({ required_error: 'idToken Google wajib diisi.' })
      .trim()
      .min(10, 'idToken Google tidak valid.'),
  }),
};

module.exports = {
  registerSchema,
  loginSchema,
  googleLoginSchema,
};
