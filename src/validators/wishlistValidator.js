const { z } = require('zod');

const listWishlistSchema = {
  query: z.object({
    inStock: z.enum(['true', 'false', '1', '0']).optional(),
  }),
};

const toggleWishlistSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      productId: raw.productId ?? raw.product_id,
      action: raw.action,
    }),
    z.object({
      productId: z.coerce
        .number({ invalid_type_error: 'productId harus berupa angka.' })
        .int()
        .positive('productId tidak valid.'),
      action: z.enum(['toggle', 'add']).optional().default('toggle'),
    })
  ),
};

const removeWishlistSchema = {
  params: z.object({
    productId: z.coerce.number().int().positive('productId tidak valid.'),
  }),
};

module.exports = {
  listWishlistSchema,
  toggleWishlistSchema,
  removeWishlistSchema,
};
