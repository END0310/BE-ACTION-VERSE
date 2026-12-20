const env = require('../config/env');

/**
 * Menghapus password_hash dari objek user sebelum dikirim ke klien
 */
const sanitizeUser = (user) => {
  if (!user) return null;
  // eslint-disable-next-line no-unused-vars
  const { password_hash, fcm_token, ...safeUser } = user;
  return {
    ...safeUser,
    avatarUrl: safeUser.avatar_url ?? null,
  };
};

/**
 * Mengubah teks menjadi URL-friendly slug
 */
const slugify = (text) => {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

/**
 * Normalisasi pagination query params
 */
const parsePagination = (query = {}, defaultLimit = 12) => {
  const rawPage = parseInt(query.page, 10);
  const rawLimit = parseInt(query.limit, 10);

  const page = !Number.isNaN(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit =
    !Number.isNaN(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : defaultLimit;
  const skip = (page - 1) * limit;

  return { page, limit, skip };
};

/**
 * Mem-parse field yang mungkin dikirim sebagai JSON string via multipart/form-data
 */
const parseMaybeJson = (value) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('[') && trimmed.endsWith(']')) ||
    (trimmed.startsWith('{') && trimmed.endsWith('}'))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch (_e) {
      return value;
    }
  }
  return value;
};

/**
 * Mengonversi nilai boolean dari query/form-data ("true"/"false"/1/0/boolean)
 */
const parseBooleanInput = (value) => {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value === 1;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  return value;
};

/**
 * Menentukan status stok produk untuk tampilan katalog & tabel Admin Stocks
 */
const resolveStockStatus = (totalStock) => {
  if (totalStock <= 0) return 'OUT_OF_STOCK';
  if (totalStock <= env.lowStockThreshold) return 'LOW_STOCK';
  return 'IN_STOCK';
};

/**
 * Memformat entitas produk lengkap dengan gambar utama, rentang harga varian, dan total stok
 */
const formatProduct = (product) => {
  if (!product) return null;

  const images = Array.isArray(product.images)
    ? [...product.images].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return (a.sort_order || 0) - (b.sort_order || 0);
      })
    : [];

  const variants = Array.isArray(product.variants)
    ? [...product.variants].sort((a, b) => a.price - b.price)
    : [];

  const primaryImageObj = images.find((img) => img.is_primary) || images[0] || null;
  const primaryImageUrl = primaryImageObj ? primaryImageObj.image_url : null;

  const totalStock = variants.reduce((sum, v) => sum + (v.stock || 0), 0);
  const prices = variants.length > 0 ? variants.map((v) => v.price) : [product.base_price];
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const stockStatus = resolveStockStatus(totalStock);

  return {
    id: product.id,
    category_id: product.category_id,
    sku: product.sku,
    name: product.name,
    slug: product.slug,
    description: product.description,
    base_price: product.base_price,
    rating: product.rating,
    is_featured: product.is_featured,
    is_active: product.is_active,
    created_at: product.created_at,
    updated_at: product.updated_at,
    category: product.category || null,
    primary_image: primaryImageUrl,
    price_range: {
      min: minPrice,
      max: maxPrice,
    },
    total_stock: totalStock,
    in_stock: totalStock > 0,
    stock_status: stockStatus,
    images,
    variants,
  };
};

/**
 * Mem-parse shipping_address_snapshot (JSON atau string terformat)
 */
const parseShippingSnapshot = (snapshot) => {
  if (!snapshot) return null;
  try {
    return JSON.parse(snapshot);
  } catch (_e) {
    return snapshot;
  }
};

/**
 * Mengubah string kosong ("") menjadi undefined agar field opsional pada FormData aman divalidasi Zod
 */
const emptyToUndefined = (value) => {
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return value;
};

module.exports = {
  sanitizeUser,
  slugify,
  parsePagination,
  parseMaybeJson,
  parseBooleanInput,
  emptyToUndefined,
  resolveStockStatus,
  formatProduct,
  parseShippingSnapshot,
};
