const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { formatProduct, parsePagination } = require('../utils/helpers');
const { buildPaginationMeta } = require('../utils/responseFormatter');

const listCategories = async () => {
  const categories = await prisma.category.findMany({
    orderBy: { id: 'asc' },
    include: {
      _count: {
        select: {
          products: {
            where: { is_active: true },
          },
        },
      },
    },
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    image_url: cat.image_url,
    active_products_count: cat._count.products,
    productCount: cat._count.products,
  }));
};

const listPublicProducts = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, 12);

  const where = {
    is_active: true,
  };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search } },
      { description: { contains: query.search } },
      { sku: { contains: query.search } },
    ];
  }

  if (query.category) {
    const categoryParam = String(query.category).trim();
    if (/^\d+$/.test(categoryParam)) {
      where.category_id = parseInt(categoryParam, 10);
    } else {
      where.category = {
        OR: [
          { slug: categoryParam.toLowerCase() },
          { name: categoryParam },
        ],
      };
    }
  }

  if (query.inStock === 'true' || query.inStock === '1') {
    where.variants = {
      some: {
        stock: { gt: 0 },
      },
    };
  } else if (query.inStock === 'false' || query.inStock === '0') {
    where.variants = {
      every: {
        stock: { lte: 0 },
      },
    };
  }

  if (query.featured === 'true' || query.featured === '1') {
    where.is_featured = true;
  } else if (query.featured === 'false' || query.featured === '0') {
    where.is_featured = false;
  }

  let orderBy = { created_at: 'desc' };
  if (query.sort === 'price_asc') {
    orderBy = { base_price: 'asc' };
  } else if (query.sort === 'price_desc') {
    orderBy = { base_price: 'desc' };
  }

  const [totalItems, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      include: {
        category: true,
        images: {
          orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
        },
        variants: {
          orderBy: { price: 'asc' },
        },
      },
    }),
  ]);

  return {
    items: products.map(formatProduct),
    meta: buildPaginationMeta(page, limit, totalItems),
  };
};

const getPublicProductDetail = async (idOrSlug) => {
  const param = String(idOrSlug).trim();
  const isNumeric = /^\d+$/.test(param);

  const includeRelations = {
    category: true,
    images: {
      orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
    },
    variants: {
      orderBy: { price: 'asc' },
    },
  };

  let product = null;

  if (isNumeric) {
    product = await prisma.product.findFirst({
      where: {
        id: parseInt(param, 10),
        is_active: true,
      },
      include: includeRelations,
    });
  }

  if (!product) {
    product = await prisma.product.findFirst({
      where: {
        slug: param,
        is_active: true,
      },
      include: includeRelations,
    });
  }

  if (!product) {
    throw new ApiError(404, 'Produk tidak ditemukan atau sudah tidak tersedia.');
  }

  return formatProduct(product);
};

module.exports = {
  listCategories,
  listPublicProducts,
  getPublicProductDetail,
};
