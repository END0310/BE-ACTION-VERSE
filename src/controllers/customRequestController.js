const customRequestService = require('../services/customRequestService');
const { resolveUploadedFileUrl, deleteUploadedFile } = require('../config/cloudinary');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const createCustomRequest = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  const uploadedUrls = [];

  try {
    for (const file of files) {
      // eslint-disable-next-line no-await-in-loop
      const url = await resolveUploadedFileUrl(req, file, 'custom-requests');
      if (url) uploadedUrls.push(url);
    }

    const created = await customRequestService.createCustomRequest(
      req.user.id,
      req.body,
      uploadedUrls
    );

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Request custom action figure berhasil diajukan.',
      data: created,
    });
  } catch (err) {
    if (uploadedUrls.length > 0) {
      await Promise.allSettled(uploadedUrls.map((url) => deleteUploadedFile(url)));
    }
    throw err;
  }
});

const getUserCustomRequests = asyncHandler(async (req, res) => {
  const { items, meta } = await customRequestService.getUserCustomRequests(
    req.user.id,
    req.query
  );
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar custom request berhasil diambil.',
    data: items,
    meta,
  });
});

const getCustomRequestDetail = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const item = await customRequestService.getCustomRequestDetail(id, req.user);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Detail custom request berhasil diambil.',
    data: item,
  });
});

const respondCustomRequest = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { action } = req.body;
  const updated = await customRequestService.respondCustomRequest(id, req.user.id, action);

  return sendSuccess(res, {
    statusCode: 200,
    message:
      action === 'APPROVE'
        ? 'Penawaran harga berhasil disetujui. Pesanan custom akan segera diproses.'
        : 'Custom request berhasil dibatalkan.',
    data: updated,
  });
});

const getAdminCustomRequests = asyncHandler(async (req, res) => {
  const { items, meta } = await customRequestService.getAdminCustomRequests(req.query);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Daftar semua custom request berhasil diambil.',
    data: items,
    meta,
  });
});

const adminUpdateCustomRequest = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const updated = await customRequestService.adminUpdateCustomRequest(id, req.body);
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Status custom request berhasil diperbarui.',
    data: updated,
  });
});

module.exports = {
  createCustomRequest,
  getUserCustomRequests,
  getCustomRequestDetail,
  respondCustomRequest,
  getAdminCustomRequests,
  adminUpdateCustomRequest,
};
