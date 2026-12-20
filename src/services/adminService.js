const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { formatProduct, parsePagination, slugify, sanitizeUser } = require('../utils/helpers');
const { buildPaginationMeta } = require('../utils/responseFormatter');
const { orderInclude, formatOrder, findOrderByIdOrNumber } = require('./orderService');

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const productInclude = {
  category: true,
  images: {
    orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
  },
  variants: {
    orderBy: { price: 'asc' },
  },
};

const generateUniqueSlug = async (tx, baseText, excludeProductId = null) => {
  const baseSlug = slugify(baseText) || `product-${Date.now()}`;
  let candidate = baseSlug;
  let counter = 2;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const existing = await tx.product.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });

    if (!existing || (excludeProductId && existing.id === excludeProductId)) {
      return candidate;
    }

    candidate = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const generateUniqueSku = async (tx, categorySlug = 'PRD') => {
  const code = String(categorySlug || 'PRD')
    .replace(/[^a-zA-Z]/g, '')
    .toUpperCase()
    .slice(0, 3)
    .padEnd(3, 'X');

  // eslint-disable-next-line no-constant-condition
  while (true) {
    const rand = Math.floor(1000 + Math.random() * 9000);
    const sku = `AV-${code}-${rand}`;
    const exists = await tx.product.findUnique({
      where: { sku },
      select: { id: true },
    });
    if (!exists) return sku;
  }
};

/**
 * 1. Dashboard Admin — Agregasi Nyata dari Database
 */
const getDashboardStats = async () => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const lastYear = currentYear - 1;
  const startOfLastYear = new Date(Date.UTC(lastYear, 0, 1, 0, 0, 0));

  const [
    ordersCompleted,
    totalOrders,
    deliveredRevenueAgg,
    activeRevenueAgg,
    totalCustomers,
    totalProducts,
    activeProducts,
    statusGroupRaw,
    ordersSinceLastYear,
    topProductGroupRaw,
    allActiveProductsForStock,
  ] = await Promise.all([
    prisma.order.count({ where: { status: 'DELIVERED' } }),
    prisma.order.count(),
    prisma.order.aggregate({
      where: { status: 'DELIVERED' },
      _sum: { total_amount: true },
    }),
    prisma.order.aggregate({
      where: { status: { not: 'CANCELLED' } },
      _sum: { total_amount: true },
    }),
    prisma.user.count({ where: { role: 'CUSTOMER' } }),
    prisma.product.count(),
    prisma.product.count({ where: { is_active: true } }),
    prisma.order.groupBy({
      by: ['status'],
      _count: { _all: true },
    }),
    prisma.order.findMany({
      where: {
        status: { not: 'CANCELLED' },
        created_at: { gte: startOfLastYear },
      },
      select: {
        total_amount: true,
        status: true,
        created_at: true,
      },
    }),
    prisma.orderItem.groupBy({
      by: ['product_id'],
      where: {
        order: {
          status: { not: 'CANCELLED' },
        },
      },
      _sum: {
        quantity: true,
        subtotal: true,
      },
      orderBy: {
        _sum: {
          quantity: 'desc',
        },
      },
      take: 5,
    }),
    prisma.product.findMany({
      where: { is_active: true },
      select: {
        id: true,
        variants: {
          select: { stock: true },
        },
      },
    }),
  ]);

  const outOfStockProducts = allActiveProductsForStock.filter((p) => {
    const sumStock = p.variants.reduce((acc, v) => acc + v.stock, 0);
    return sumStock <= 0;
  }).length;

  // Breakdown status pesanan
  const ordersByStatus = {
    PENDING: 0,
    PROCESSING: 0,
    SHIPPED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };
  for (const row of statusGroupRaw) {
    ordersByStatus[row.status] = row._count._all;
  }

  // Tren pendapatan bulanan (Jan - Dec untuk tahun ini vs tahun lalu)
  const monthlyThisYear = new Array(12).fill(0);
  const monthlyLastYear = new Array(12).fill(0);
  const monthlyOrderCount = new Array(12).fill(0);

  for (const ord of ordersSinceLastYear) {
    const d = new Date(ord.created_at);
    const yr = d.getFullYear();
    const mo = d.getMonth();
    if (yr === currentYear) {
      monthlyThisYear[mo] += ord.total_amount;
      monthlyOrderCount[mo] += 1;
    } else if (yr === lastYear) {
      monthlyLastYear[mo] += ord.total_amount;
    }
  }

  const revenueTrend = MONTH_LABELS.map((month, idx) => ({
    month,
    monthNumber: idx + 1,
    revenue: monthlyThisYear[idx],
    thisYear: monthlyThisYear[idx],
    lastYear: monthlyLastYear[idx],
    ordersCount: monthlyOrderCount[idx],
  }));

  // Tren pendapatan mingguan (4 minggu terakhir)
  const weeklyRevenueTrend = [];
  for (let w = 3; w >= 0; w -= 1) {
    const end = new Date(now.getTime() - w * 7 * 24 * 60 * 60 * 1000);
    const start = new Date(end.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekOrders = ordersSinceLastYear.filter((o) => {
      const t = new Date(o.created_at).getTime();
      return t > start.getTime() && t <= end.getTime();
    });
    weeklyRevenueTrend.push({
      weekLabel: `Minggu -${w === 0 ? 'Ini' : w}`,
      startDate: start.toISOString().slice(0, 10),
      endDate: end.toISOString().slice(0, 10),
      revenue: weekOrders.reduce((s, o) => s + o.total_amount, 0),
      ordersCount: weekOrders.length,
    });
  }

  // Top Products berdasarkan kuantitas terjual
  const topProductIds = topProductGroupRaw.map((row) => row.product_id);
  const topProductEntities =
    topProductIds.length > 0
      ? await prisma.product.findMany({
          where: { id: { in: topProductIds } },
          include: productInclude,
        })
      : [];

  const productEntityMap = new Map(topProductEntities.map((p) => [p.id, formatProduct(p)]));

  const topProducts = topProductGroupRaw.map((row) => {
    const prod = productEntityMap.get(row.product_id);
    const sold = row._sum.quantity || 0;
    const rev = row._sum.subtotal || 0;
    return {
      id: row.product_id,
      product_id: row.product_id,
      sku: prod?.sku || null,
      name: prod?.name || 'Produk Dihapus',
      slug: prod?.slug || null,
      primary_image: prod?.primary_image || null,
      category: prod?.category?.name || null,
      base_price: prod?.base_price || 0,
      total_sold: sold,
      totalSold: sold,
      soldCount: sold,
      total_revenue: rev,
      revenue: rev,
    };
  });

  return {
    ordersCompleted,
    totalOrders,
    totalRevenue: deliveredRevenueAgg._sum.total_amount || 0,
    grossActiveRevenue: activeRevenueAgg._sum.total_amount || 0,
    totalCustomers,
    totalProducts,
    activeProducts,
    outOfStockProducts,
    ordersByStatus,
    revenueTrend,
    weeklyRevenueTrend,
    topProducts,
  };
};

/**
 * 2. Manajemen Produk Admin (Stocks)
 */
const listAdminProducts = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, 12);

  const where = {};

  if (query.search) {
    where.OR = [
      { name: { contains: query.search } },
      { sku: { contains: query.search } },
      { description: { contains: query.search } },
    ];
  }

  if (query.category) {
    const catParam = String(query.category).trim();
    if (/^\d+$/.test(catParam)) {
      where.category_id = parseInt(catParam, 10);
    } else {
      where.category = { slug: catParam.toLowerCase() };
    }
  }

  if (query.isActive === 'true' || query.isActive === '1') {
    where.is_active = true;
  } else if (query.isActive === 'false' || query.isActive === '0') {
    where.is_active = false;
  }

  const allMatching = await prisma.product.findMany({
    where,
    orderBy: { created_at: 'desc' },
    include: productInclude,
  });

  let formatted = allMatching.map(formatProduct);

  const stockFilter = query.stockFilter || 'all';
  if (stockFilter === 'out_of_stock') {
    formatted = formatted.filter((p) => p.total_stock <= 0);
  } else if (stockFilter === 'highest') {
    formatted.sort((a, b) => b.total_stock - a.total_stock);
  } else if (stockFilter === 'lowest') {
    formatted.sort((a, b) => a.total_stock - b.total_stock);
  }

  const totalItems = formatted.length;
  const paginatedItems = formatted.slice(skip, skip + limit);

  return {
    items: paginatedItems,
    meta: buildPaginationMeta(page, limit, totalItems),
  };
};

const createAdminProduct = async (payload, uploadedImageUrls = []) => {
  const category = await prisma.category.findUnique({
    where: { id: payload.category_id },
  });

  if (!category) {
    throw new ApiError(404, 'Kategori produk tidak ditemukan.');
  }

  const variantsInput =
    Array.isArray(payload.variants) && payload.variants.length > 0
      ? payload.variants
      : [
          {
            name: 'Standard',
            price: payload.base_price ?? 0,
            stock: payload.stock ?? 0,
          },
        ];

  const resolvedBasePrice =
    payload.base_price !== undefined
      ? payload.base_price
      : Math.min(...variantsInput.map((v) => v.price));

  const allImageUrls = [
    ...uploadedImageUrls,
    ...(Array.isArray(payload.image_urls) ? payload.image_urls : []),
  ];

  const created = await prisma.$transaction(async (tx) => {
    if (payload.sku) {
      const existingSku = await tx.product.findUnique({
        where: { sku: payload.sku },
      });
      if (existingSku) {
        throw new ApiError(409, `SKU "${payload.sku}" sudah digunakan oleh produk lain.`);
      }
    }

    const sku = payload.sku || (await generateUniqueSku(tx, category.slug));
    const slug = await generateUniqueSlug(tx, payload.slug || payload.name);

    return tx.product.create({
      data: {
        category_id: payload.category_id,
        sku,
        name: payload.name,
        slug,
        description: payload.description,
        base_price: resolvedBasePrice,
        rating: payload.rating ?? 4.9,
        is_featured: Boolean(payload.is_featured),
        is_active: payload.is_active !== undefined ? Boolean(payload.is_active) : true,
        images:
          allImageUrls.length > 0
            ? {
                create: allImageUrls.map((url, idx) => ({
                  image_url: url,
                  is_primary: idx === 0,
                  sort_order: idx,
                })),
              }
            : undefined,
        variants: {
          create: variantsInput.map((v) => ({
            name: v.name,
            price: v.price,
            stock: v.stock ?? 0,
          })),
        },
      },
      include: productInclude,
    });
  });

  return formatProduct(created);
};

const updateAdminProduct = async (productId, payload, uploadedImageUrls = []) => {
  const existingProduct = await prisma.product.findUnique({
    where: { id: productId },
    include: {
      images: true,
      variants: true,
    },
  });

  if (!existingProduct) {
    throw new ApiError(404, 'Produk tidak ditemukan.');
  }

  if (payload.category_id !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: payload.category_id },
    });
    if (!category) {
      throw new ApiError(404, 'Kategori produk tidak ditemukan.');
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updateData = {};

    if (payload.category_id !== undefined) updateData.category_id = payload.category_id;
    if (payload.name !== undefined) updateData.name = payload.name;
    if (payload.description !== undefined) updateData.description = payload.description;
    if (payload.base_price !== undefined) updateData.base_price = payload.base_price;
    if (payload.rating !== undefined) updateData.rating = payload.rating;
    if (payload.is_featured !== undefined) updateData.is_featured = payload.is_featured;
    if (payload.is_active !== undefined) updateData.is_active = payload.is_active;

    if (payload.sku !== undefined && payload.sku !== existingProduct.sku) {
      const skuTaken = await tx.product.findUnique({ where: { sku: payload.sku } });
      if (skuTaken && skuTaken.id !== productId) {
        throw new ApiError(409, `SKU "${payload.sku}" sudah digunakan oleh produk lain.`);
      }
      updateData.sku = payload.sku;
    }

    if (payload.slug !== undefined) {
      updateData.slug = await generateUniqueSlug(tx, payload.slug, productId);
    } else if (payload.name !== undefined && payload.name !== existingProduct.name) {
      updateData.slug = await generateUniqueSlug(tx, payload.name, productId);
    }

    // Sinkronisasi varian (tambah / update / hapus varian)
    if (Array.isArray(payload.variants) && payload.variants.length > 0) {
      const existingVariants = existingProduct.variants;
      const keptVariantIds = new Set();

      for (const incoming of payload.variants) {
        let matched = null;
        if (incoming.id) {
          matched = existingVariants.find((ev) => ev.id === incoming.id);
        }
        if (!matched) {
          matched = existingVariants.find(
            (ev) =>
              !keptVariantIds.has(ev.id) &&
              ev.name.toLowerCase() === incoming.name.toLowerCase()
          );
        }

        if (matched) {
          keptVariantIds.add(matched.id);
          await tx.productVariant.update({
            where: { id: matched.id },
            data: {
              name: incoming.name,
              price: incoming.price,
              stock: incoming.stock ?? 0,
            },
          });
        } else {
          const newVar = await tx.productVariant.create({
            data: {
              product_id: productId,
              name: incoming.name,
              price: incoming.price,
              stock: incoming.stock ?? 0,
            },
          });
          keptVariantIds.add(newVar.id);
        }
      }

      const variantsToDelete = existingVariants
        .filter((ev) => !keptVariantIds.has(ev.id))
        .map((ev) => ev.id);

      if (variantsToDelete.length > 0) {
        await tx.productVariant.deleteMany({
          where: { id: { in: variantsToDelete } },
        });
      }

      // Jika base_price tidak dikirim eksplisit, selaraskan ke harga varian terendah jika perlu
      if (payload.base_price === undefined) {
        updateData.base_price = Math.min(...payload.variants.map((v) => v.price));
      }
    }

    // Sinkronisasi gambar produk jika ada file baru atau array image_urls dikirim
    const incomingUrls = [
      ...uploadedImageUrls,
      ...(Array.isArray(payload.image_urls) ? payload.image_urls : []),
    ];

    if (incomingUrls.length > 0) {
      if (payload.keep_existing_images && existingProduct.images.length > 0) {
        const startOrder = existingProduct.images.length;
        await tx.productImage.createMany({
          data: incomingUrls.map((url, idx) => ({
            product_id: productId,
            image_url: url,
            is_primary: false,
            sort_order: startOrder + idx,
          })),
        });
      } else {
        await tx.productImage.deleteMany({
          where: { product_id: productId },
        });
        await tx.productImage.createMany({
          data: incomingUrls.map((url, idx) => ({
            product_id: productId,
            image_url: url,
            is_primary: idx === 0,
            sort_order: idx,
          })),
        });
      }
    }

    return tx.product.update({
      where: { id: productId },
      data: updateData,
      include: productInclude,
    });
  });

  return formatProduct(updated);
};

/**
 * Soft-Delete Produk (is_active = false) agar histori order_items tetap utuh
 */
const softDeleteAdminProduct = async (productId) => {
  const existing = await prisma.product.findUnique({
    where: { id: productId },
  });

  if (!existing) {
    throw new ApiError(404, 'Produk tidak ditemukan.');
  }

  const deactivated = await prisma.product.update({
    where: { id: productId },
    data: { is_active: false },
    include: productInclude,
  });

  return formatProduct(deactivated);
};

/**
 * 3. Manajemen Kategori Admin
 */
const createAdminCategory = async (payload) => {
  const slug = slugify(payload.slug || payload.name);
  if (!slug) {
    throw new ApiError(400, 'Slug kategori tidak valid.');
  }

  const existing = await prisma.category.findUnique({
    where: { slug },
  });

  if (existing) {
    throw new ApiError(409, `Kategori dengan slug "${slug}" sudah terdaftar.`);
  }

  return prisma.category.create({
    data: {
      name: payload.name,
      slug,
      image_url: payload.image_url || null,
    },
  });
};

const updateAdminCategory = async (categoryId, payload) => {
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!existing) {
    throw new ApiError(404, 'Kategori tidak ditemukan.');
  }

  const updateData = {};
  if (payload.name !== undefined) updateData.name = payload.name;
  if (payload.image_url !== undefined) updateData.image_url = payload.image_url;

  if (payload.slug !== undefined || payload.name !== undefined) {
    const targetSlug = slugify(payload.slug || payload.name);
    if (targetSlug && targetSlug !== existing.slug) {
      const slugTaken = await prisma.category.findUnique({
        where: { slug: targetSlug },
      });
      if (slugTaken && slugTaken.id !== categoryId) {
        throw new ApiError(409, `Slug kategori "${targetSlug}" sudah digunakan.`);
      }
      updateData.slug = targetSlug;
    }
  }

  return prisma.category.update({
    where: { id: categoryId },
    data: updateData,
  });
};

const deleteAdminCategory = async (categoryId) => {
  const existing = await prisma.category.findUnique({
    where: { id: categoryId },
  });

  if (!existing) {
    throw new ApiError(404, 'Kategori tidak ditemukan.');
  }

  const relatedProductCount = await prisma.product.count({
    where: { category_id: categoryId },
  });

  if (relatedProductCount > 0) {
    throw new ApiError(
      400,
      `Kategori "${existing.name}" tidak dapat dihapus karena masih memiliki ${relatedProductCount} produk terkait.`
    );
  }

  await prisma.category.delete({
    where: { id: categoryId },
  });

  return { deletedId: categoryId };
};

/**
 * 4. Manajemen Pesanan Admin + Auto-Restock saat CANCELLED
 */
const listAdminOrders = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, 10);

  const where = {};

  if (query.status) {
    where.status = query.status;
  }

  if (query.search) {
    where.OR = [
      { order_number: { contains: query.search } },
      { user: { name: { contains: query.search } } },
      { user: { email: { contains: query.search } } },
    ];
  }

  const [totalItems, orders] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      skip,
      take: limit,
      include: orderInclude,
    }),
  ]);

  return {
    items: orders.map((order) => formatOrder(order, true)),
    meta: buildPaginationMeta(page, limit, totalItems),
  };
};

const getAdminOrderDetail = async (idOrNumber) => {
  const order = await findOrderByIdOrNumber(idOrNumber);

  if (!order) {
    throw new ApiError(404, 'Pesanan tidak ditemukan.');
  }

  return formatOrder(order, true);
};

const updateAdminOrderStatus = async (idOrNumber, nextStatus) => {
  const existingOrder = await findOrderByIdOrNumber(idOrNumber);

  if (!existingOrder) {
    throw new ApiError(404, 'Pesanan tidak ditemukan.');
  }

  const currentStatus = existingOrder.status;

  if (currentStatus === nextStatus) {
    return formatOrder(existingOrder, true);
  }

  if (currentStatus === 'CANCELLED') {
    throw new ApiError(
      400,
      'Pesanan yang sudah berstatus CANCELLED tidak dapat diubah kembali statusnya.'
    );
  }

  if (currentStatus === 'DELIVERED') {
    throw new ApiError(
      400,
      'Pesanan yang sudah berstatus DELIVERED tidak dapat diubah atau dibatalkan.'
    );
  }

  // Aturan Bisnis 7: Pembatalan oleh Admin hanya boleh dari PENDING atau PROCESSING + Auto-Restock
  if (nextStatus === 'CANCELLED') {
    if (!['PENDING', 'PROCESSING'].includes(currentStatus)) {
      throw new ApiError(
        400,
        `Pesanan dengan status ${currentStatus} tidak dapat dibatalkan. Pembatalan hanya diizinkan pada status PENDING atau PROCESSING.`
      );
    }

    const cancelledOrder = await prisma.$transaction(async (tx) => {
      const updated = await tx.order.updateMany({
        where: {
          id: existingOrder.id,
          status: { in: ['PENDING', 'PROCESSING'] },
        },
        data: {
          status: 'CANCELLED',
        },
      });

      if (updated.count === 0) {
        throw new ApiError(400, 'Gagal membatalkan pesanan karena status telah berubah.');
      }

      for (const item of existingOrder.items) {
        if (item.variant_id) {
          await tx.productVariant.updateMany({
            where: { id: item.variant_id },
            data: {
              stock: { increment: item.quantity },
            },
          });
        }
      }

      return tx.order.findUnique({
        where: { id: existingOrder.id },
        include: orderInclude,
      });
    });

    return formatOrder(cancelledOrder, true);
  }

  const updatedOrder = await prisma.order.update({
    where: { id: existingOrder.id },
    data: { status: nextStatus },
    include: orderInclude,
  });

  return formatOrder(updatedOrder, true);
};

/**
 * 5. Daftar Pelanggan Admin beserta Jumlah Pesanan & Total Belanja
 */
const listAdminCustomers = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, 10);

  const where = {
    role: 'CUSTOMER',
  };

  if (query.search) {
    where.OR = [
      { name: { contains: query.search } },
      { email: { contains: query.search } },
      { phone: { contains: query.search } },
    ];
  }

  const [totalItems, customers] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip,
      take: limit,
      include: {
        orders: {
          select: {
            id: true,
            total_amount: true,
            status: true,
          },
        },
      },
    }),
  ]);

  const formattedCustomers = customers.map((customer) => {
    const safe = sanitizeUser(customer);
    const orders = customer.orders || [];
    const validOrders = orders.filter((o) => o.status !== 'CANCELLED');
    const deliveredOrders = orders.filter((o) => o.status === 'DELIVERED');
    const totalSpent = validOrders.reduce((sum, o) => sum + o.total_amount, 0);

    return {
      id: safe.id,
      customer_code: `CUST-${String(safe.id).padStart(4, '0')}`,
      name: safe.name,
      email: safe.email,
      phone: safe.phone,
      avatar_url: safe.avatar_url,
      role: safe.role,
      created_at: safe.created_at,
      updated_at: safe.updated_at,
      total_orders: orders.length,
      completed_orders: deliveredOrders.length,
      total_spent: totalSpent,
      totalOrders: orders.length,
      totalSpent,
    };
  });

  return {
    items: formattedCustomers,
    meta: buildPaginationMeta(page, limit, totalItems),
  };
};

module.exports = {
  getDashboardStats,
  listAdminProducts,
  createAdminProduct,
  updateAdminProduct,
  softDeleteAdminProduct,
  createAdminCategory,
  updateAdminCategory,
  deleteAdminCategory,
  listAdminOrders,
  getAdminOrderDetail,
  updateAdminOrderStatus,
  listAdminCustomers,
};
