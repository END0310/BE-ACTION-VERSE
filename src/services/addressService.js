const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');

const listUserAddresses = async (userId) => {
  return prisma.address.findMany({
    where: { user_id: userId },
    orderBy: [{ is_default: 'desc' }, { id: 'desc' }],
  });
};

const createAddress = async (userId, data) => {
  return prisma.$transaction(async (tx) => {
    const existingCount = await tx.address.count({
      where: { user_id: userId },
    });

    // Aturan bisnis: Alamat pertama yang dibuat user otomatis is_default = true
    const shouldBeDefault = existingCount === 0 ? true : Boolean(data.is_default);

    if (shouldBeDefault && existingCount > 0) {
      await tx.address.updateMany({
        where: { user_id: userId },
        data: { is_default: false },
      });
    }

    return tx.address.create({
      data: {
        user_id: userId,
        label: data.label,
        recipient_name: data.recipient_name,
        phone: data.phone,
        full_address: data.full_address,
        city: data.city,
        postal_code: data.postal_code,
        is_default: shouldBeDefault,
      },
    });
  });
};

const updateAddress = async (userId, addressId, data) => {
  const existing = await prisma.address.findUnique({
    where: { id: addressId },
  });

  if (!existing) {
    throw new ApiError(404, 'Alamat pengiriman tidak ditemukan.');
  }

  if (existing.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses untuk mengubah alamat ini.');
  }

  return prisma.$transaction(async (tx) => {
    const updatePayload = {};
    if (data.label !== undefined) updatePayload.label = data.label;
    if (data.recipient_name !== undefined) updatePayload.recipient_name = data.recipient_name;
    if (data.phone !== undefined) updatePayload.phone = data.phone;
    if (data.full_address !== undefined) updatePayload.full_address = data.full_address;
    if (data.city !== undefined) updatePayload.city = data.city;
    if (data.postal_code !== undefined) updatePayload.postal_code = data.postal_code;

    if (data.is_default === true) {
      await tx.address.updateMany({
        where: {
          user_id: userId,
          id: { not: addressId },
        },
        data: { is_default: false },
      });
      updatePayload.is_default = true;
    } else if (data.is_default === false && existing.is_default) {
      // Jika alamat utama di-unset tetapi user masih punya alamat lain, promosikan alamat terbaru lain
      const fallbackAddress = await tx.address.findFirst({
        where: {
          user_id: userId,
          id: { not: addressId },
        },
        orderBy: { id: 'desc' },
      });

      if (fallbackAddress) {
        updatePayload.is_default = false;
        await tx.address.update({
          where: { id: fallbackAddress.id },
          data: { is_default: true },
        });
      } else {
        // Satu-satunya alamat tetap menjadi default
        updatePayload.is_default = true;
      }
    }

    return tx.address.update({
      where: { id: addressId },
      data: updatePayload,
    });
  });
};

const deleteAddress = async (userId, addressId) => {
  const existing = await prisma.address.findUnique({
    where: { id: addressId },
  });

  if (!existing) {
    throw new ApiError(404, 'Alamat pengiriman tidak ditemukan.');
  }

  if (existing.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses untuk menghapus alamat ini.');
  }

  await prisma.$transaction(async (tx) => {
    await tx.address.delete({
      where: { id: addressId },
    });

    // Aturan bisnis: Jika alamat is_default dihapus dan masih ada alamat lain, jadikan alamat terbaru sebagai default
    if (existing.is_default) {
      const latestRemaining = await tx.address.findFirst({
        where: { user_id: userId },
        orderBy: { id: 'desc' },
      });

      if (latestRemaining) {
        await tx.address.update({
          where: { id: latestRemaining.id },
          data: { is_default: true },
        });
      }
    }
  });

  return { deletedId: addressId };
};

module.exports = {
  listUserAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
