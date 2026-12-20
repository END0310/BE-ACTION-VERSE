const prisma = require('../config/prisma');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');

const formatCartResponse = (cartItems) => {
  const formattedItems = cartItems.map((item) => {
    const images = Array.isArray(item.product.images) ? item.product.images : [];
    const primaryImg = images.find((img) => img.is_primary) || images[0] || null;
    const unitPrice = item.variant.price;
    const itemSubtotal = unitPrice * item.quantity;
    const availableStock = item.variant.stock;
    const isOutOfStock =
      !item.product.is_active || availableStock <= 0 || item.quantity > availableStock;

    return {
      id: item.id,
      user_id: item.user_id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      unit_price: unitPrice,
      subtotal: itemSubtotal,
      available_stock: availableStock,
      is_out_of_stock: isOutOfStock,
      image_url: primaryImg ? primaryImg.image_url : null,
      primary_image: primaryImg ? primaryImg.image_url : null,
      product: {
        id: item.product.id,
        sku: item.product.sku,
        name: item.product.name,
        slug: item.product.slug,
        base_price: item.product.base_price,
        is_active: item.product.is_active,
        category: item.product.category || null,
        primary_image: primaryImg ? primaryImg.image_url : null,
      },
      variant: {
        id: item.variant.id,
        name: item.variant.name,
        price: item.variant.price,
        stock: item.variant.stock,
      },
    };
  });

  const subtotal = formattedItems.reduce((sum, i) => sum + i.subtotal, 0);
  const shippingCost = formattedItems.length > 0 ? env.shippingFlatRate : 0;
  const totalAmount = formattedItems.length > 0 ? subtotal + shippingCost : 0;
  const hasOutOfStockItem = formattedItems.some((i) => i.is_out_of_stock);
  const totalQuantity = formattedItems.reduce((sum, i) => sum + i.quantity, 0);

  return {
    items: formattedItems,
    subtotal,
    shippingCost,
    totalAmount,
    hasOutOfStockItem,
    summary: {
      totalItems: formattedItems.length,
      totalQuantity,
      subtotal,
      shippingCost,
      totalAmount,
      hasOutOfStockItem,
    },
  };
};

const getUserCart = async (userId) => {
  const cartItems = await prisma.cartItem.findMany({
    where: { user_id: userId },
    orderBy: { id: 'desc' },
    include: {
      product: {
        include: {
          category: true,
          images: {
            orderBy: [{ is_primary: 'desc' }, { sort_order: 'asc' }],
          },
        },
      },
      variant: true,
    },
  });

  return formatCartResponse(cartItems);
};

const addItemToCart = async (userId, { productId, variantId, quantity }) => {
  const product = await prisma.product.findFirst({
    where: {
      id: productId,
      is_active: true,
    },
  });

  if (!product) {
    throw new ApiError(404, 'Produk tidak ditemukan atau sudah tidak tersedia.');
  }

  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
  });

  if (!variant || variant.product_id !== productId) {
    throw new ApiError(400, 'Varian produk tidak valid untuk produk yang dipilih.');
  }

  if (variant.stock <= 0) {
    throw new ApiError(400, `Stok varian "${variant.name}" untuk produk "${product.name}" sedang habis.`);
  }

  const existingCartItem = await prisma.cartItem.findUnique({
    where: {
      user_id_product_id_variant_id: {
        user_id: userId,
        product_id: productId,
        variant_id: variantId,
      },
    },
  });

  const newQuantity = (existingCartItem ? existingCartItem.quantity : 0) + quantity;

  if (newQuantity > variant.stock) {
    throw new ApiError(
      400,
      `Jumlah total di keranjang (${newQuantity}) melebihi sisa stok varian "${variant.name}" yang tersedia (${variant.stock}).`
    );
  }

  if (existingCartItem) {
    await prisma.cartItem.update({
      where: { id: existingCartItem.id },
      data: { quantity: newQuantity },
    });
  } else {
    await prisma.cartItem.create({
      data: {
        user_id: userId,
        product_id: productId,
        variant_id: variantId,
        quantity: newQuantity,
      },
    });
  }

  return getUserCart(userId);
};

const updateCartItemQuantity = async (userId, itemId, quantity) => {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
    include: {
      product: true,
      variant: true,
    },
  });

  if (!cartItem) {
    throw new ApiError(404, 'Item keranjang tidak ditemukan.');
  }

  if (cartItem.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke item keranjang ini.');
  }

  if (!cartItem.product.is_active) {
    throw new ApiError(400, 'Produk ini sudah tidak aktif. Silakan hapus dari keranjang.');
  }

  if (cartItem.variant.stock <= 0) {
    throw new ApiError(400, `Stok varian "${cartItem.variant.name}" sedang habis.`);
  }

  if (quantity > cartItem.variant.stock) {
    throw new ApiError(
      400,
      `Kuantitas (${quantity}) melebihi sisa stok yang tersedia (${cartItem.variant.stock}).`
    );
  }

  await prisma.cartItem.update({
    where: { id: itemId },
    data: { quantity },
  });

  return getUserCart(userId);
};

const removeCartItem = async (userId, itemId) => {
  const cartItem = await prisma.cartItem.findUnique({
    where: { id: itemId },
  });

  if (!cartItem) {
    throw new ApiError(404, 'Item keranjang tidak ditemukan.');
  }

  if (cartItem.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses untuk menghapus item keranjang ini.');
  }

  await prisma.cartItem.delete({
    where: { id: itemId },
  });

  return getUserCart(userId);
};

module.exports = {
  getUserCart,
  addItemToCart,
  updateCartItemQuantity,
  removeCartItem,
};
