const promotionService = require('../services/promotionService');
const { resolveUploadedFileUrl } = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getPublicPromotions = asyncHandler(async (_req, res) => {
  const promotions = await promotionService.getActivePromotions();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar promo aktif berhasil diambil.',
    data: promotions,
  });
});

const getAdminPromotions = asyncHandler(async (_req, res) => {
  const promotions = await promotionService.getAllAdminPromotions();
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar seluruh promo berhasil diambil.',
    data: promotions,
  });
});

const createPromotion = asyncHandler(async (req, res) => {
  const payload = { ...req.body };

  if (req.file) {
    payload.imageUrl = await resolveUploadedFileUrl(req, req.file, 'promotions');
  }

  const { promotion, fcmResult } = await promotionService.createPromotion(payload);

  let message = 'Promo berhasil dibuat.';
  if (payload.sendPush) {
    message = fcmResult?.sent
      ? 'Promo berhasil dibuat dan notifikasi push terkirim ke pelanggan.'
      : 'Promo berhasil dibuat, namun push notifikasi FCM belum aktif di server.';
  }

  return sendSuccess(res, {
    statusCode: 201,
    message,
    data: promotion,
  });
});

const updatePromotion = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const payload = { ...req.body };

  if (req.file) {
    payload.imageUrl = await resolveUploadedFileUrl(req, req.file, 'promotions');
  }

  const updated = await promotionService.updatePromotion(id, payload);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Promo berhasil diperbarui.',
    data: updated,
  });
});

const pushPromotion = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { promotion, fcmResult } = await promotionService.pushPromotion(id);

  return sendSuccess(res, {
    statusCode: 200,
    message: fcmResult?.sent
      ? 'Notifikasi push promo berhasil dikirim ke seluruh pelanggan.'
      : 'Promo siap, namun layanan FCM server (FIREBASE_SERVICE_ACCOUNT_JSON) belum dikonfigurasi.',
    data: {
      promotion,
      pushDelivered: Boolean(fcmResult?.sent),
      reason: fcmResult?.reason || null,
    },
  });
});

const deletePromotion = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  await promotionService.deletePromotion(id);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Promo berhasil dihapus.',
    data: { id },
  });
});

module.exports = {
  getPublicPromotions,
  getAdminPromotions,
  createPromotion,
  updatePromotion,
  pushPromotion,
  deletePromotion,
};
