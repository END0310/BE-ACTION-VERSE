const { z } = require('zod');
const { parseMaybeJson, parseBooleanInput, emptyToUndefined } = require('../utils/helpers');

const variantInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  name: z
    .string({ required_error: 'Nama varian wajib diisi.' })
    .trim()
    .min(1, 'Nama varian tidak boleh kosong.')
    .max(100, 'Nama varian maksimal 100 karakter.'),
  price: z.coerce
    .number({ invalid_type_error: 'Harga varian harus berupa angka (IDR).' })
    .int('Harga varian harus bilangan bulat (IDR).')
    .min(0, 'Harga varian tidak boleh negatif.'),
  stock: z.coerce
    .number({ invalid_type_error: 'Stok varian harus berupa angka.' })
    .int('Stok varian harus bilangan bulat.')
    .min(0, 'Stok varian tidak boleh negatif.')
    .default(0),
});

const parseImageUrlsInput = (rawImages) => {
  if (rawImages === undefined || rawImages === null || rawImages === '') return undefined;
  const parsed = parseMaybeJson(rawImages);
  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => (typeof item === 'string' ? item.trim() : item?.image_url || item?.url || ''))
      .filter(Boolean);
  }
  if (typeof parsed === 'string' && parsed.trim() !== '') {
    return parsed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return undefined;
};

const adminProductsQuerySchema = {
  query: z.object({
    stockFilter: z
      .enum(['all', 'highest', 'lowest', 'out_of_stock'])
      .optional()
      .default('all'),
    search: z.string().trim().optional(),
    category: z.string().trim().optional(),
    isActive: z.enum(['true', 'false', '1', '0']).optional(),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(12),
  }),
};

const createProductSchema = {
  body: z.preprocess(
    (raw = {}) => ({
      category_id: emptyToUndefined(raw.category_id ?? raw.categoryId),
      sku: emptyToUndefined(raw.sku),
      name: raw.name,
      slug: emptyToUndefined(raw.slug),
      description: raw.description,
      base_price: emptyToUndefined(raw.base_price ?? raw.basePrice),
      rating: emptyToUndefined(raw.rating),
      is_featured: parseBooleanInput(emptyToUndefined(raw.is_featured ?? raw.isFeatured)),
      is_active: parseBooleanInput(emptyToUndefined(raw.is_active ?? raw.isActive)),
      stock: emptyToUndefined(raw.stock),
      variants: parseMaybeJson(emptyToUndefined(raw.variants)),
      image_urls: parseImageUrlsInput(
        raw.image_urls ?? raw.imageUrls ?? raw.images ?? raw.imageUrl ?? raw.image_url
      ),
    }),
    z.object({
      category_id: z.coerce
        .number({ invalid_type_error: 'categoryId harus berupa angka.' })
        .int()
        .positive('Kategori produk wajib dipilih.'),
      sku: z.string().trim().min(2).max(60).optional(),
      name: z
        .string({ required_error: 'Nama produk wajib diisi.' })
        .trim()
        .min(2, 'Nama produk minimal 2 karakter.')
        .max(190, 'Nama produk maksimal 190 karakter.'),
      slug: z.string().trim().min(2).max(190).optional(),
      description: z
        .string({ required_error: 'Deskripsi produk wajib diisi.' })
        .trim()
        .min(5, 'Deskripsi produk minimal 5 karakter.'),
      base_price: z.coerce
        .number({ invalid_type_error: 'Harga dasar harus berupa angka (IDR).' })
        .int('Harga dasar harus bilangan bulat (IDR).')
        .min(0, 'Harga dasar tidak boleh negatif.')
        .optional(),
      rating: z.coerce.number().min(0).max(5).optional().default(4.9),
      is_featured: z.boolean().optional().default(false),
      is_active: z.boolean().optional().default(true),
      stock: z.coerce.number().int().min(0).optional(),
      variants: z.array(variantInputSchema).min(1, 'Minimal 1 varian produk diperlukan.').optional(),
      image_urls: z.array(z.string().url('Format URL gambar tidak valid.')).optional(),
    })
  ),
};

const updateProductSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID produk tidak valid.'),
  }),
  body: z.preprocess(
    (raw = {}) => ({
      category_id: emptyToUndefined(raw.category_id ?? raw.categoryId),
      sku: emptyToUndefined(raw.sku),
      name: emptyToUndefined(raw.name),
      slug: emptyToUndefined(raw.slug),
      description: emptyToUndefined(raw.description),
      base_price: emptyToUndefined(raw.base_price ?? raw.basePrice),
      rating: emptyToUndefined(raw.rating),
      is_featured: parseBooleanInput(emptyToUndefined(raw.is_featured ?? raw.isFeatured)),
      is_active: parseBooleanInput(emptyToUndefined(raw.is_active ?? raw.isActive)),
      keep_existing_images: parseBooleanInput(
        emptyToUndefined(raw.keep_existing_images ?? raw.keepExistingImages)
      ),
      variants:
        raw.variants !== undefined && raw.variants !== ''
          ? parseMaybeJson(raw.variants)
          : undefined,
      image_urls: parseImageUrlsInput(
        raw.image_urls ?? raw.imageUrls ?? raw.images ?? raw.imageUrl ?? raw.image_url
      ),
    }),
    z.object({
      category_id: z.coerce.number().int().positive().optional(),
      sku: z.string().trim().min(2).max(60).optional(),
      name: z.string().trim().min(2).max(190).optional(),
      slug: z.string().trim().min(2).max(190).optional(),
      description: z.string().trim().min(5).optional(),
      base_price: z.coerce.number().int().min(0).optional(),
      rating: z.coerce.number().min(0).max(5).optional(),
      is_featured: z.boolean().optional(),
      is_active: z.boolean().optional(),
      keep_existing_images: z.boolean().optional().default(false),
      variants: z.array(variantInputSchema).min(1, 'Minimal 1 varian produk diperlukan.').optional(),
      image_urls: z.array(z.string().url('Format URL gambar tidak valid.')).optional(),
    })
  ),
};

const productIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID produk tidak valid.'),
  }),
};

const createCategorySchema = {
  body: z.preprocess(
    (raw = {}) => ({
      name: raw.name,
      slug: emptyToUndefined(raw.slug),
      image_url: emptyToUndefined(raw.image_url ?? raw.imageUrl),
    }),
    z.object({
      name: z
        .string({ required_error: 'Nama kategori wajib diisi.' })
        .trim()
        .min(2, 'Nama kategori minimal 2 karakter.')
        .max(100, 'Nama kategori maksimal 100 karakter.'),
      slug: z.string().trim().min(2).max(100).optional(),
      image_url: z.string().trim().url('Format URL gambar tidak valid.').optional().nullable(),
    })
  ),
};

const updateCategorySchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID kategori tidak valid.'),
  }),
  body: z.preprocess(
    (raw = {}) => ({
      name: emptyToUndefined(raw.name),
      slug: emptyToUndefined(raw.slug),
      image_url:
        raw.image_url === null || raw.imageUrl === null
          ? null
          : emptyToUndefined(raw.image_url ?? raw.imageUrl),
    }),
    z.object({
      name: z.string().trim().min(2).max(100).optional(),
      slug: z.string().trim().min(2).max(100).optional(),
      image_url: z.string().trim().url('Format URL gambar tidak valid.').optional().nullable(),
    })
  ),
};

const categoryIdParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive('ID kategori tidak valid.'),
  }),
};

const adminOrdersQuerySchema = {
  query: z.object({
    search: z.string().trim().optional(),
    status: z
      .enum(['PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'])
      .optional(),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(10),
  }),
};

const updateOrderStatusSchema = {
  params: z.object({
    id: z.string().trim().min(1, 'ID pesanan wajib diisi.'),
  }),
  body: z.object({
    status: z.enum(['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'], {
      errorMap: () => ({
        message: 'Status tidak valid. Pilihan status Admin: PROCESSING, SHIPPED, DELIVERED, atau CANCELLED.',
      }),
    }),
  }),
};

const adminCustomersQuerySchema = {
  query: z.object({
    search: z.string().trim().optional(),
    page: z.coerce.number().int().positive().optional().default(1),
    limit: z.coerce.number().int().positive().max(100).optional().default(10),
  }),
};

module.exports = {
  adminProductsQuerySchema,
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  createCategorySchema,
  updateCategorySchema,
  categoryIdParamSchema,
  adminOrdersQuerySchema,
  updateOrderStatusSchema,
  adminCustomersQuerySchema,
};
