const { z } = require('zod');
const { parseBooleanInput } = require('../utils/helpers');

const addressIdParamSchema = z.object({
  id: z.coerce.number().int().positive('ID alamat tidak valid.'),
});

const normalizeAddressBody = (raw = {}) => ({
  label: raw.label,
  recipient_name: raw.recipient_name ?? raw.recipientName,
  phone: raw.phone,
  full_address: raw.full_address ?? raw.fullAddress,
  city: raw.city,
  postal_code: raw.postal_code ?? raw.postalCode,
  is_default: parseBooleanInput(raw.is_default ?? raw.isDefault),
});

const createAddressSchema = {
  body: z.preprocess(
    normalizeAddressBody,
    z.object({
      label: z
        .string({ required_error: 'Label alamat (misal: Home / Kantor) wajib diisi.' })
        .trim()
        .min(2, 'Label alamat minimal 2 karakter.')
        .max(50, 'Label alamat maksimal 50 karakter.'),
      recipient_name: z
        .string({ required_error: 'Nama penerima wajib diisi.' })
        .trim()
        .min(2, 'Nama penerima minimal 2 karakter.')
        .max(100, 'Nama penerima maksimal 100 karakter.'),
      phone: z
        .string({ required_error: 'Nomor telepon penerima wajib diisi.' })
        .trim()
        .min(8, 'Nomor telepon minimal 8 digit.')
        .max(20, 'Nomor telepon maksimal 20 digit.'),
      full_address: z
        .string({ required_error: 'Alamat lengkap wajib diisi.' })
        .trim()
        .min(5, 'Alamat lengkap minimal 5 karakter.'),
      city: z
        .string({ required_error: 'Kota/Kabupaten wajib diisi.' })
        .trim()
        .min(2, 'Kota/Kabupaten minimal 2 karakter.')
        .max(100, 'Kota/Kabupaten maksimal 100 karakter.'),
      postal_code: z
        .string({ required_error: 'Kode pos wajib diisi.' })
        .trim()
        .min(4, 'Kode pos minimal 4 karakter.')
        .max(10, 'Kode pos maksimal 10 karakter.'),
      is_default: z.boolean().optional().default(false),
    })
  ),
};

const updateAddressSchema = {
  params: addressIdParamSchema,
  body: z.preprocess(
    normalizeAddressBody,
    z.object({
      label: z.string().trim().min(2).max(50).optional(),
      recipient_name: z.string().trim().min(2).max(100).optional(),
      phone: z.string().trim().min(8).max(20).optional(),
      full_address: z.string().trim().min(5).optional(),
      city: z.string().trim().min(2).max(100).optional(),
      postal_code: z.string().trim().min(4).max(10).optional(),
      is_default: z.boolean().optional(),
    })
  ),
};

const deleteAddressSchema = {
  params: addressIdParamSchema,
};

module.exports = {
  createAddressSchema,
  updateAddressSchema,
  deleteAddressSchema,
};
