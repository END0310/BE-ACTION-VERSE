const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { UPLOADS_ROOT } = require('./config/multer');
const apiV1Routes = require('./routes');
const ApiError = require('./utils/ApiError');
const { sendSuccess } = require('./utils/responseFormatter');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

const app = express();

// Mendukung reverse proxy Railway / Render agar req.protocol menghasilkan https secara akurat
app.set('trust proxy', 1);

// Keamanan HTTP Headers (izinkan cross-origin resource agar React & Flutter dapat memuat gambar /uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Konfigurasi CORS dinamis (mendukung "*" atau daftar multi-origin dipisahkan koma)
const corsOptions = {
  origin: (origin, callback) => {
    if (!origin || env.corsOrigin === '*') {
      return callback(null, true);
    }
    if (Array.isArray(env.corsOrigin) && env.corsOrigin.includes(origin)) {
      return callback(null, true);
    }
    return callback(new ApiError(403, `Origin ${origin} tidak diizinkan oleh kebijakan CORS.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
};

app.use(cors(corsOptions));

// HTTP Request Logger
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static Media Fallback (/uploads)
app.use('/uploads', express.static(UPLOADS_ROOT));

// Root Welcome Endpoint
app.get('/', (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Selamat datang di ActionVerse RESTful API v1.',
    data: {
      name: 'ActionVerse Back-End API',
      version: '1.0.0',
      docs: '/api/v1/health',
    },
  });
});

// Mount seluruh endpoint RESTful API v1
app.use('/api/v1', apiV1Routes);

// 404 & Centralized Error Handler
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
