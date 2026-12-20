const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { parsePagination } = require('../utils/helpers');
const fcmService = require('./fcmService');
const { deleteUploadedFile } = require('../config/cloudinary');

const STATUS_LABELS_ID = {
  SUBMITTED: 'Diajukan',
  REVIEWING: 'Sedang Ditinjau',
  QUOTED: 'Penawaran Harga Tersedia',
  APPROVED: 'Disetujui Pelanggan',
  IN_PRODUCTION: 'Dalam Proses Produksi 3D',
  COMPLETED: 'Selesai Dikerjakan',
  REJECTED: 'Ditolak',
  CANCELLED: 'Dibatalkan',
};

const formatCustomRequest = (item) => {
  if (!item) return null;
  const images = Array.isArray(item.images)
    ? [...item.images]
        .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
        .map((img) => ({
          id: img.id,
          imageUrl: img.image_url,
          sortOrder: img.sort_order,
        }))
    : [];

  return {
    id: item.id,
    requestNumber: item.request_number,
    userId: item.user_id,
    title: item.title,
    categoryName: item.category_name,
    scaleSize: item.scale_size,
    finishType: item.finish_type,
    budgetEstimate: item.budget_estimate,
    quotedPrice: item.quoted_price,
    description: item.description,
    status: item.status,
    adminNote: item.admin_note,
    createdAt: item.created_at,
    updatedAt: item.updated_at,
    images,
    user: item.user
      ? {
          id: item.user.id,
          name: item.user.name,
          email: item.user.email,
          phone: item.user.phone,
          avatarUrl: item.user.avatar_url,
        }
      : undefined,
  };
};

const generateRequestNumber = async (tx) => {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const prefix = `CR-${yyyy}${mm}${dd}-`;

  const last = await tx.customRequest.findFirst({
    where: { request_number: { startsWith: prefix } },
    orderBy: { id: 'desc' },
    select: { request_number: true },
  });

  let nextSeq = 1;
  if (last && last.request_number) {
    const numPart = parseInt(last.request_number.replace(prefix, ''), 10);
    if (!Number.isNaN(numPart) && numPart >= 1) {
      nextSeq = numPart + 1;
    }
  }

  return `${prefix}${String(nextSeq).padStart(3, '0')}`;
};

const createCustomRequest = async (userId, payload, uploadedImageUrls = []) => {
  try {
    const created = await prisma.$transaction(async (tx) => {
      const requestNumber = await generateRequestNumber(tx);
      return tx.customRequest.create({
        data: {
          request_number: requestNumber,
          user_id: userId,
          title: payload.title,
          category_name: payload.categoryName,
          scale_size: payload.scaleSize,
          finish_type: payload.finishType || 'FULL_COLOR',
          budget_estimate: payload.budgetEstimate ?? null,
          description: payload.description,
          status: 'SUBMITTED',
          images:
            uploadedImageUrls.length > 0
              ? {
                  create: uploadedImageUrls.map((url, idx) => ({
                    image_url: url,
                    sort_order: idx,
                  })),
                }
              : undefined,
        },
        include: {
          images: { orderBy: { sort_order: 'asc' } },
        },
      });
    });

    return formatCustomRequest(created);
  } catch (err) {
    // Rollback file yang terlanjur terupload jika transaksi DB gagal
    if (uploadedImageUrls.length > 0) {
      await Promise.allSettled(uploadedImageUrls.map((url) => deleteUploadedFile(url)));
    }
    throw err;
  }
};

const getUserCustomRequests = async (userId, query = {}) => {
  const { page, limit, skip } = parsePagination(query, 15);
  const where = { user_id: userId };

  if (query.status && query.status.toUpperCase() !== 'ALL') {
    where.status = query.status.toUpperCase();
  }

  const [totalItems, rows] = await Promise.all([
    prisma.customRequest.count({ where }),
    prisma.customRequest.findMany({
      where,
      include: { images: { orderBy: { sort_order: 'asc' } } },
      orderBy: { created_at: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    items: rows.map(formatCustomRequest),
    meta: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  };
};

const getCustomRequestDetail = async (id, user) => {
  const item = await prisma.customRequest.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sort_order: 'asc' } },
      user: true,
    },
  });

  if (!item) {
    throw new ApiError(404, 'Custom request tidak ditemukan.');
  }

  if (user.role !== 'ADMIN' && item.user_id !== user.id) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke custom request ini.');
  }

  return formatCustomRequest(item);
};

const respondCustomRequest = async (id, userId, action) => {
  const item = await prisma.customRequest.findUnique({
    where: { id },
    include: { images: { orderBy: { sort_order: 'asc' } } },
  });

  if (!item) {
    throw new ApiError(404, 'Custom request tidak ditemukan.');
  }

  if (item.user_id !== userId) {
    throw new ApiError(403, 'Anda tidak memiliki akses ke custom request ini.');
  }

  let nextStatus;
  if (action === 'APPROVE') {
    if (item.status !== 'QUOTED' || !item.quoted_price) {
      throw new ApiError(
        400,
        'Penawaran hanya dapat disetujui jika status masih QUOTED dan harga penawaran sudah ditetapkan.'
      );
    }
    nextStatus = 'APPROVED';
  } else if (action === 'CANCEL') {
    if (!['SUBMITTED', 'REVIEWING', 'QUOTED'].includes(item.status)) {
      throw new ApiError(
        400,
        'Request yang sudah disetujui, diproduksi, selesai, atau dibatalkan tidak dapat dibatalkan.'
      );
    }
    nextStatus = 'CANCELLED';
  } else {
    throw new ApiError(400, 'Aksi tidak valid.');
  }

  const updated = await prisma.customRequest.update({
    where: { id },
    data: { status: nextStatus },
    include: { images: { orderBy: { sort_order: 'asc' } } },
  });

  return formatCustomRequest(updated);
};

const getAdminCustomRequests = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, 20);
  const where = {};

  if (query.status && query.status.toUpperCase() !== 'ALL') {
    where.status = query.status.toUpperCase();
  }

  if (query.search && query.search.trim()) {
    const keyword = query.search.trim();
    where.OR = [
      { request_number: { contains: keyword } },
      { title: { contains: keyword } },
      { user: { name: { contains: keyword } } },
      { user: { email: { contains: keyword } } },
    ];
  }

  const [totalItems, rows] = await Promise.all([
    prisma.customRequest.count({ where }),
    prisma.customRequest.findMany({
      where,
      include: {
        images: { orderBy: { sort_order: 'asc' } },
        user: true,
      },
      orderBy: { created_at: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    items: rows.map(formatCustomRequest),
    meta: {
      page,
      limit,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limit)),
    },
  };
};

const adminUpdateCustomRequest = async (id, { status, quotedPrice, adminNote }) => {
  const existing = await prisma.customRequest.findUnique({
    where: { id },
    include: { user: true },
  });

  if (!existing) {
    throw new ApiError(404, 'Custom request tidak ditemukan.');
  }

  if (existing.status === 'CANCELLED') {
    throw new ApiError(400, 'Request yang sudah dibatalkan pelanggan tidak dapat diubah.');
  }

  const effectiveQuotedPrice =
    quotedPrice !== undefined ? quotedPrice : existing.quoted_price;
  const effectiveAdminNote =
    adminNote !== undefined ? adminNote : existing.admin_note;

  if (status === 'QUOTED' && (!effectiveQuotedPrice || effectiveQuotedPrice <= 0)) {
    throw new ApiError(
      400,
      'Harga penawaran (quotedPrice) wajib diisi dan lebih dari 0 saat mengubah status ke QUOTED.'
    );
  }

  if (status === 'REJECTED' && (!effectiveAdminNote || !effectiveAdminNote.trim())) {
    throw new ApiError(
      400,
      'Catatan admin (adminNote) wajib diisi sebagai alasan penolakan.'
    );
  }

  const updateData = { status };
  if (quotedPrice !== undefined) updateData.quoted_price = quotedPrice;
  if (adminNote !== undefined) {
    updateData.admin_note = adminNote === '' ? null : adminNote;
  }

  const updated = await prisma.customRequest.update({
    where: { id },
    data: updateData,
    include: {
      images: { orderBy: { sort_order: 'asc' } },
      user: true,
    },
  });

  // Kirim FCM push notification ke customer (non-blocking / graceful)
  if (updated.user?.fcm_token) {
    const statusLabel = STATUS_LABELS_ID[status] || status;
    let body = `Status request ${updated.request_number} (${updated.title}) diperbarui menjadi ${statusLabel}.`;
    if (status === 'QUOTED' && updated.quoted_price) {
      body = `Penawaran harga Rp ${updated.quoted_price.toLocaleString('id-ID')} untuk ${updated.request_number} sudah tersedia!`;
    } else if (status === 'REJECTED' && updated.admin_note) {
      body = `Request ${updated.request_number} ditolak: ${updated.admin_note}`;
    }

    await fcmService.sendToToken({
      token: updated.user.fcm_token,
      title: `Update Custom Figure: ${statusLabel}`,
      body,
      data: {
        type: 'CUSTOM_REQUEST',
        customRequestId: updated.id,
        requestNumber: updated.request_number,
        status,
      },
    });
  }

  return formatCustomRequest(updated);
};

module.exports = {
  createCustomRequest,
  getUserCustomRequests,
  getCustomRequestDetail,
  respondCustomRequest,
  getAdminCustomRequests,
  adminUpdateCustomRequest,
};
