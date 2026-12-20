const prisma = require('../config/prisma');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { generateOrderNumber } = require('../utils/orderNumberGenerator');
const { parsePagination, parseShippingSnapshot, sanitizeUser } = require('../utils/helpers');
const { buildPaginationMeta } = require('../utils/responseFormatter');

const orderInclude = {
  user: true,
  items: {
    include: {
      product: {
        select: {
          id: true,
          sku: true,
          name: true,
          slug: true,
          images: {
            orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
            take: 1,
          },
        },
      },
      variant: {
        select: {
          id: true,
          name: true,
          price: true,
          stock: true,
        },
      },
    },
  },
};

const formatOrder = (order, includeUser = false) => {
  if (!order) return null;

  const formattedItems = (order.items || []).map((item) => {
    const primaryImg = item.product?.images?.[0]?.image_url || null;
    return {
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      product_name_snapshot: item.product_name_snapshot,
      variant_name_snapshot: item.variant_name_snapshot,
      unit_price: item.unit_price,
      quantity: item.quantity,
      subtotal: item.subtotal,
      image_url: primaryImg,
      primary_image: primaryImg,
      product_slug: item.product?.slug || null,
    };
  });

  const totalQuantity = formattedItems.reduce((sum, item) => sum + item.quantity, 0);

  const result = {
    id: order.id,
    order_number: order.order_number,
    user_id: order.user_id,
    shipping_address_snapshot: order.shipping_address_snapshot,
    shipping_address: parseShippingSnapshot(order.shipping_address_snapshot),
    payment_method: order.payment_method,
    subtotal: order.subtotal,
    shipping_cost: order.shipping_cost,
    total_amount: order.total_amount,
    status: order.status,
    total_items: formattedItems.length,
    total_quantity: totalQuantity,
    created_at: order.created_at,
    updated_at: order.updated_at,
    items: formattedItems,
  };

  if (includeUser && order.user) {
    result.user = sanitizeUser(order.user);
  }

  return result;
};

const findOrderByIdOrNumber = async (idOrNumber, client = prisma) => {
  const param = String(idOrNumber).trim();
  if (/^\d+$/.test(param)) {
    const byId = await client.order.findUnique({
      where: { id: parseInt(param, 10) },
      include: orderInclude,
    });
    if (byId) return byId;
  }

  return client.order.findUnique({
    where: { order_number: param },
    include: orderInclude,
  });
};

/**
 * Checkout Atomik Anti-Race Condition (dibungkus penuh dalam prisma.$transaction)
 */
const checkoutOrder = async (userId, { addressId, paymentMethod }) => {
  const MAX_RETRIES = 3;

  for (let attempt = 0; attempt < MAX_RETRIES; attempt += 1) {
    try {
      const createdOrder = await prisma.$transaction(async (tx) => {
        // 1. Validasi alamat pengiriman milik user
        const address = await tx.address.findUnique({
          where: { id: addressId },
        });

        if (!address || address.user_id !== userId) {
          throw new ApiError(
            400,
            'Alamat pengiriman tidak ditemukan atau bukan milik akun Anda.'
          );
        }

        // 2. Ambil & validasi keranjang tidak kosong
        const cartItems = await tx.cartItem.findMany({
          where: { user_id: userId },
          include: {
            product: true,
            variant: true,
          },
        });

        if (cartItems.length === 0) {
          throw new ApiError(
            400,
            'Keranjang belanja Anda kosong. Tambahkan produk terlebih dahulu sebelum checkout.'
          );
        }

        // 3 & 4. Validasi produk aktif + kurangi stok varian secara atomik (row-level condition stock >= quantity)
        for (const item of cartItems) {
          if (!item.product.is_active) {
            throw new ApiError(
              400,
              `Produk "${item.product.name}" sudah tidak aktif dan tidak dapat dipesan.`
            );
          }

          if (item.variant.stock < item.quantity) {
            throw new ApiError(
              400,
              `Stok tidak mencukupi untuk produk "${item.product.name}" varian "${item.variant.name}" (tersisa: ${item.variant.stock}, diminta: ${item.quantity}).`
            );
          }

          const updatedVariant = await tx.productVariant.updateMany({
            where: {
              id: item.variant_id,
              stock: { gte: item.quantity },
            },
            data: {
              stock: { decrement: item.quantity },
            },
          });

          if (updatedVariant.count === 0) {
            throw new ApiError(
              400,
              `Stok varian "${item.variant.name}" untuk produk "${item.product.name}" baru saja habis. Transaksi dibatalkan.`
            );
          }
        }

        // 5. Kalkulasi nominal IDR & buat snapshot alamat + nomor order unik AV-YYYYMMDD-XXX
        const subtotal = cartItems.reduce(
          (sum, item) => sum + item.variant.price * item.quantity,
          0
        );
        const shippingCost = env.shippingFlatRate; // Rp 25.000 flat rate
        const totalAmount = subtotal + shippingCost;

        const shippingSnapshot = JSON.stringify({
          label: address.label,
          recipient_name: address.recipient_name,
          phone: address.phone,
          full_address: address.full_address,
          city: address.city,
          postal_code: address.postal_code,
        });

        const orderNumber = await generateOrderNumber(tx, attempt);

        const order = await tx.order.create({
          data: {
            order_number: orderNumber,
            user_id: userId,
            shipping_address_snapshot: shippingSnapshot,
            payment_method: paymentMethod,
            subtotal,
            shipping_cost: shippingCost,
            total_amount: totalAmount,
            status: 'PENDING',
            items: {
              create: cartItems.map((item) => ({
                product_id: item.product_id,
                variant_id: item.variant_id,
                product_name_snapshot: item.product.name,
                variant_name_snapshot: item.variant.name,
                unit_price: item.variant.price,
                quantity: item.quantity,
                subtotal: item.variant.price * item.quantity,
              })),
            },
          },
          include: orderInclude,
        });

        // 6. Hapus seluruh cart_items milik user
        await tx.cartItem.deleteMany({
          where: { user_id: userId },
        });

        return order;
      });

      return formatOrder(createdOrder);
    } catch (error) {
      // Retry hanya jika terjadi benturan unik pada order_number secara bersamaan
      const isOrderNumberCollision =
        error.code === 'P2002' &&
        String(error.meta?.target || '').includes('order_number') &&
        attempt < MAX_RETRIES - 1;

      if (!isOrderNumberCollision) {
        throw error;
      }
    }
  }

  throw new ApiError(500, 'Gagal membuat nomor pesanan unik. Silakan coba kembali.');
};

const listCustomerOrders = async (userId, query = {}) => {
  const { page, limit, skip } = parsePagination(query, 10);

  const where = {
    user_id: userId,
  };

  if (query.status) {
    where.status = query.status;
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
    items: orders.map((order) => formatOrder(order, false)),
    meta: buildPaginationMeta(page, limit, totalItems),
  };
};

const getCustomerOrderDetail = async (userId, idOrNumber) => {
  const order = await findOrderByIdOrNumber(idOrNumber);

  if (!order) {
    throw new ApiError(404, 'Pesanan tidak ditemukan.');
  }

  if (order.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki izin untuk melihat pesanan ini.');
  }

  return formatOrder(order, false);
};

/**
 * Pembatalan pesanan oleh Customer (HANYA jika status masih PENDING) + Auto-Restock Atomik
 */
const cancelCustomerOrder = async (userId, idOrNumber) => {
  const existingOrder = await findOrderByIdOrNumber(idOrNumber);

  if (!existingOrder) {
    throw new ApiError(404, 'Pesanan tidak ditemukan.');
  }

  if (existingOrder.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki izin untuk membatalkan pesanan ini.');
  }

  if (existingOrder.status !== 'PENDING') {
    throw new ApiError(
      400,
      `Pesanan dengan status ${existingOrder.status} tidak dapat dibatalkan oleh pelanggan. Hanya pesanan berstatus PENDING yang dapat dibatalkan.`
    );
  }

  const cancelledOrder = await prisma.$transaction(async (tx) => {
    const updated = await tx.order.updateMany({
      where: {
        id: existingOrder.id,
        status: 'PENDING',
      },
      data: {
        status: 'CANCELLED',
      },
    });

    if (updated.count === 0) {
      throw new ApiError(400, 'Status pesanan telah berubah dan tidak dapat dibatalkan.');
    }

    // Auto-restock setiap item ke product_variants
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

  return formatOrder(cancelledOrder, false);
};

module.exports = {
  orderInclude,
  formatOrder,
  findOrderByIdOrNumber,
  checkoutOrder,
  listCustomerOrders,
  getCustomerOrderDetail,
  cancelCustomerOrder,
};
