const env = require('../config/env');

let messagingClient = null;
let fcmReady = false;
let initAttempted = false;

const initFirebaseAdmin = () => {
  if (initAttempted) return fcmReady;
  initAttempted = true;

  const raw = env.firebaseServiceAccountJson;
  if (!raw) {
    console.warn(
      '[FCM] FIREBASE_SERVICE_ACCOUNT_JSON belum diset — push notification berjalan dalam mode fallback (graceful skip).'
    );
    return false;
  }

  try {
    // eslint-disable-next-line global-require
    const { initializeApp, getApps, cert } = require('firebase-admin/app');
    // eslint-disable-next-line global-require
    const { getMessaging } = require('firebase-admin/messaging');

    let parsedJson = null;
    if (raw.startsWith('{')) {
      parsedJson = JSON.parse(raw);
    } else {
      const decoded = Buffer.from(raw, 'base64').toString('utf8');
      parsedJson = JSON.parse(decoded);
    }

    if (getApps().length === 0) {
      initializeApp({
        credential: cert(parsedJson),
      });
    }

    messagingClient = getMessaging();
    fcmReady = true;
    console.log(`[FCM] Firebase Admin SDK berhasil diinisialisasi (${parsedJson.project_id}).`);
    return true;
  } catch (err) {
    console.error('[FCM] Gagal inisialisasi Firebase Admin SDK:', err.message);
    fcmReady = false;
    return false;
  }
};

const stringifyData = (data = {}) => {
  const result = {};
  Object.entries(data).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      result[key] = String(val);
    }
  });
  return result;
};

/**
 * Mengirim push notification broadcast ke topic (default: all_customers)
 */
const sendTopicNotification = async ({
  topic = 'all_customers',
  title,
  body,
  data = {},
}) => {
  if (!initFirebaseAdmin() || !messagingClient) {
    return { sent: false, reason: 'FCM_NOT_CONFIGURED' };
  }

  try {
    const messageId = await messagingClient.send({
      topic,
      notification: {
        title: String(title || 'ActionVerse'),
        body: String(body || ''),
      },
      data: stringifyData(data),
    });
    return { sent: true, messageId };
  } catch (err) {
    console.error('[FCM] Gagal kirim topic notification:', err.message);
    return { sent: false, reason: err.message };
  }
};

/**
 * Mengirim push notification ke satu perangkat user (fcm_token)
 */
const sendToToken = async ({ token, title, body, data = {} }) => {
  if (!token || typeof token !== 'string' || !token.trim()) {
    return { sent: false, reason: 'NO_TOKEN' };
  }

  if (!initFirebaseAdmin() || !messagingClient) {
    return { sent: false, reason: 'FCM_NOT_CONFIGURED' };
  }

  try {
    const messageId = await messagingClient.send({
      token: token.trim(),
      notification: {
        title: String(title || 'ActionVerse'),
        body: String(body || ''),
      },
      data: stringifyData(data),
    });
    return { sent: true, messageId };
  } catch (err) {
    console.error('[FCM] Gagal kirim token notification:', err.message);
    return { sent: false, reason: err.message };
  }
};

module.exports = {
  sendTopicNotification,
  sendToToken,
};
