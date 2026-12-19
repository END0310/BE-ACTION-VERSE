const { z } = require('zod');

const listProductsSchema = {
  query: z.object({
    search: z.string().trim().optional(),
    category: z.string().trim().optional(),
    inStock: z.enum(['true', 'false', '1', '0']).optional(),
    featured: z.enum(['true', 'false', '1', '0']).optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).optional().default('newest'),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(12),
  }),
};

const productDetailParamSchema = {
  params: z.object({
    id: z.string().trim().min(1, 'ID atau slug produk wajib diisi.'),
  }),
};

module.exports = {
  listProductsSchema,
  productDetailParamSchema,
};
