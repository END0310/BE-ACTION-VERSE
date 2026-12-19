const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { formatProduct } = require('../utils/helpers');

const productInclude = {
  category: true,
  images: {
    orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
  },
  variants: {
    orderBy: { price: 'asc' },
  },
};

const formatWishlistEntry = (entry) => ({
  id: entry.id,
  user_id: entry.user_id,
  product_id: entry.product_id,
  created_at: entry.created_at,
  product: formatProduct(entry.product),
});

const getUserWishlists = async (userId, query = {}) => {
  const productFilter = {
    is_active: true,
  };

  if (query.inStock === 'true' || query.inStock === '1') {
    productFilter.variants = {
      some: {
        stock: { gt: 0 },
      },
    };
  }

  const entries = await prisma.wishlist.findMany({
    where: {
      user_id: userId,
      product: productFilter,
    },
    orderBy: { created_at: 'desc' },
    include: {
      product: {
        include: productInclude,
      },
    },
  });

  return entries.map(formatWishlistEntry);
};

const addOrToggleWishlist = async (userId, { productId, action = 'toggle' }) => {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      is_active: true,
    },
  });

  if (!product) {
    throw new ApiError(404, 'Produk tidak ditemukan atau sudah tidak aktif.');
  }

  const existing = await prisma.wishlist.findUnique({
    where: {
      user_id_product_id: {
        user_id: userId,
        product_id: productId,
      },
    },
    include: {
      product: {
        include: productInclude,
      },
    },
  });

  if (existing) {
    if (action === 'add') {
      return {
        statusCode: 200,
        message: 'Produk sudah berada di daftar wishlist.',
        data: {
          isWishlisted: true,
          product_id: productId,
          wishlist: formatWishlistEntry(existing),
        },
      };
    }

    await prisma.wishlist.delete({
      where: { id: existing.id },
    });

    return {
      statusCode: 200,
      message: 'Produk dihapus dari daftar wishlist.',
      data: {
        isWishlisted: false,
        product_id: productId,
        wishlist: null,
      },
    };
  }

  const created = await prisma.wishlist.create({
    data: {
      user_id: userId,
      product_id: productId,
    },
    include: {
      product: {
        include: productInclude,
      },
    },
  });

  return {
    statusCode: 201,
    message: 'Produk berhasil ditambahkan ke wishlist.',
    data: {
      isWishlisted: true,
      product_id: productId,
      wishlist: formatWishlistEntry(created),
    },
  };
};

const removeFromWishlist = async (userId, productId) => {
  const existing = await prisma.wishlist.findUnique({
    where: {
      user_id_product_id: {
        user_id: userId,
        product_id: productId,
      },
    },
  });

  if (!existing) {
    throw new ApiError(404, 'Produk tidak ditemukan di daftar wishlist Anda.');
  }

  await prisma.wishlist.delete({
    where: { id: existing.id },
  });

  return {
    isWishlisted: false,
    product_id: productId,
  };
};

module.exports = {
  getUserWishlists,
  addOrToggleWishlist,
  removeFromWishlist,
};
