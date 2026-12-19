const { z } = require('zod');

const addToCartSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      productId: raw.productId ?? raw.product_id,
      variantId: raw.variantId ?? raw.variant_id,
      quantity: raw.quantity ?? 1,
    }),
    z.object({
      productId: z.coerce
        .number({ invalid_type_error: 'productId harus berupa angka.' })
        .int()
        .positive('productId tidak valid.'),
      variantId: z.coerce
        .number({ invalid_type_error: 'variantId harus berupa angka.' })
        .int()
        .positive('variantId tidak valid.'),
      quantity: z.coerce
        .number({ invalid_type_error: 'Kuantitas harus berupa angka.' })
        .int('Kuantitas harus bilangan bulat.')
        .min(1, 'Kuantitas minimal 1.'),
    })
  ),
};

const updateCartItemSchema = {
  params: z.object({
    itemId: z.coerce.number().int().positive('ID item keranjang tidak valid.'),
  }),
  body: z.object({
    quantity: z.coerce
      .number({ invalid_type_error: 'Kuantitas harus berupa angka.' })
      .int('Kuantitas harus bilangan bulat.')
      .min(1, 'Kuantitas minimal 1.'),
  }),
};

const removeCartItemSchema = {
  params: z.object({
    itemId: z.coerce.number().int().positive('ID item keranjang tidak valid.'),
  }),
};

module.exports = {
  addToCartSchema,
  updateCartItemSchema,
  removeCartItemSchema,
};
