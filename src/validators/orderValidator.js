const { z } = require('zod');
const env = require('../config/env');

const PAYMENT_ALIASES = {
  cod: 'COD',
  'cash on delivery': 'COD',
  'bayar di tempat': 'COD',
  qris: 'QRIS',
  bca: 'Transfer Bank BCA',
  'transfer bank bca': 'Transfer Bank BCA',
  'bank bca': 'Transfer Bank BCA',
  mandiri: 'Transfer Bank Mandiri',
  'transfer bank mandiri': 'Transfer Bank Mandiri',
  'bank mandiri': 'Transfer Bank Mandiri',
  bni: 'Transfer Bank BNI',
  'transfer bank bni': 'Transfer Bank BNI',
  'bank bni': 'Transfer Bank BNI',
  gopay: 'GoPay',
  dana: 'DANA',
};

const normalizePaymentMethod = (val) => {
  if (typeof val !== 'string') return val;
  const trimmed = val.trim();
  const mapped = PAYMENT_ALIASES[trimmed.toLowerCase()];
  return mapped || trimmed;
};

const checkoutSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      addressId: raw.addressId ?? raw.address_id,
      paymentMethod: normalizePaymentMethod(raw.paymentMethod ?? raw.payment_method),
    }),
    z.object({
      addressId: z.coerce
        .number({ invalid_type_error: 'addressId harus berupa angka.' })
        .int()
        .positive('addressId wajib dipilih.'),
      paymentMethod: z.enum(env.allowedPaymentMethods, {
        errorMap: () => ({
          message: `Metode pembayaran tidak valid. Pilihan yang tersedia: ${env.allowedPaymentMethods.join(', ')}.`,
        }),
      }),
    })
  ),
};

const listOrdersSchema = {
  query: z.object({
    status: z
      .enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
      .optional(),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(10),
  }),
};

const orderIdParamSchema = {
  params: z.object({
    id: z.string().trim().min(1, 'ID pesanan wajib diisi.'),
  }),
};

module.exports = {
  checkoutSchema,
  listOrdersSchema,
  orderIdParamSchema,
};
