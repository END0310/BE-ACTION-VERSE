const prisma = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const fcmService = require('./fcmService');
const { deleteUploadedFile } = require('../config/cloudinary');

const formatPromotion = (promo) => {
  if (!promo) return null;
  return {
    id: promo.id,
    title: promo.title,
    subtitle: promo.subtitle,
    imageUrl: promo.image_url,
    actionType: promo.action_type,
    actionValue: promo.action_value,
    isActive: promo.is_active,
    pushSent: promo.push_sent,
    startDate: promo.start_date,
    endDate: promo.end_date,
    sortOrder: promo.sort_order,
    createdAt: promo.created_at,
    updatedAt: promo.updated_at,
  };
};

const getActivePromotions = async () => {
  const now = new Date();
  const promotions = await prisma.promotion.findMany({
    where: {
      is_active: true,
      AND: [
        { OR: [{ start_date: null }, { start_date: { lte: now } }] },
        { OR: [{ end_date: null }, { end_date: { gte: now } }] },
      ],
    },
    orderBy: [{ sort_order: 'asc' }, { created_at: 'desc' }],
  });

  return promotions.map(formatPromotion);
};

const getAllAdminPromotions = async () => {
  const promotions = await prisma.promotion.findMany({
    orderBy: [{ sort_order: 'asc' }, { created_at: 'desc' }],
  });
  return promotions.map(formatPromotion);
};

const sendPromotionBroadcast = async (promo) => {
  const fcmResult = await fcmService.sendTopicNotification({
    topic: 'all_customers',
    title: `Promo Baru: ${promo.title}`,
    body: promo.subtitle || 'Cek promo terbaru ActionVerse sekarang!',
    data: {
      type: 'PROMOTION',
      promotionId: promo.id,
      actionType: promo.action_type,
      actionValue: promo.action_value || '',
    },
  });

  if (fcmResult.sent) {
    const updated = await prisma.promotion.update({
      where: { id: promo.id },
      data: { push_sent: true },
    });
    return { promotion: formatPromotion(updated), fcmResult };
  }

  return { promotion: formatPromotion(promo), fcmResult };
};

const createPromotion = async (payload) => {
  if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
    throw new ApiError(400, 'Tanggal berakhir promo tidak boleh lebih awal dari tanggal mulai.');
  }

  const created = await prisma.promotion.create({
    data: {
      title: payload.title,
      subtitle: payload.subtitle ?? null,
      image_url: payload.imageUrl ?? null,
      action_type: payload.actionType || 'CATALOG',
      action_value: payload.actionValue ?? null,
      is_active: payload.isActive !== undefined ? payload.isActive : true,
      push_sent: false,
      start_date: payload.startDate ?? null,
      end_date: payload.endDate ?? null,
      sort_order: payload.sortOrder ?? 0,
    },
  });

  if (payload.sendPush) {
    const { promotion, fcmResult } = await sendPromotionBroadcast(created);
    return { promotion, fcmResult };
  }

  return { promotion: formatPromotion(created), fcmResult: null };
};

const updatePromotion = async (id, payload) => {
  const existing = await prisma.promotion.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Promo tidak ditemukan.');
  }

  const nextStart = payload.startDate !== undefined ? payload.startDate : existing.start_date;
  const nextEnd = payload.endDate !== undefined ? payload.endDate : existing.end_date;
  if (nextStart && nextEnd && nextEnd < nextStart) {
    throw new ApiError(400, 'Tanggal berakhir promo tidak boleh lebih awal dari tanggal mulai.');
  }

  const updateData = {};
  if (payload.title !== undefined) updateData.title = payload.title;
  if (payload.subtitle !== undefined) updateData.subtitle = payload.subtitle;
  if (payload.imageUrl !== undefined) updateData.image_url = payload.imageUrl;
  if (payload.actionType !== undefined) updateData.action_type = payload.actionType;
  if (payload.actionValue !== undefined) updateData.action_value = payload.actionValue;
  if (payload.isActive !== undefined) updateData.is_active = payload.isActive;
  if (payload.startDate !== undefined) updateData.start_date = payload.startDate;
  if (payload.endDate !== undefined) updateData.end_date = payload.endDate;
  if (payload.sortOrder !== undefined) updateData.sort_order = payload.sortOrder;

  const updated = await prisma.promotion.update({
    where: { id },
    data: updateData,
  });

  if (
    payload.imageUrl !== undefined &&
    existing.image_url &&
    existing.image_url !== payload.imageUrl
  ) {
    await deleteUploadedFile(existing.image_url);
  }

  return formatPromotion(updated);
};

const pushPromotion = async (id) => {
  const existing = await prisma.promotion.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Promo tidak ditemukan.');
  }
  return sendPromotionBroadcast(existing);
};

const deletePromotion = async (id) => {
  const existing = await prisma.promotion.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, 'Promo tidak ditemukan.');
  }

  await prisma.promotion.delete({ where: { id } });
  if (existing.image_url) {
    await deleteUploadedFile(existing.image_url);
  }

  return { id };
};

module.exports = {
  getActivePromotions,
  getAllAdminPromotions,
  createPromotion,
  updatePromotion,
  pushPromotion,
  deletePromotion,
};
