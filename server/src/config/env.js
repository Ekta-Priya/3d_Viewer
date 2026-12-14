import 'dotenv/config';
import path from 'node:path';

const toInt = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const env = {
  port: toInt(process.env.PORT, 5000),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/product_viewer',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, '')) // a trailing slash would never match the browser's Origin header
    .filter(Boolean),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').replace(/\/$/, ''),
  maxUploadMb: toInt(process.env.MAX_UPLOAD_MB, 50),
  uploadDir: path.resolve(process.env.UPLOAD_DIR || 'uploads'),
};
