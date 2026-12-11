import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyModelFile } from '../utils/verifyModelFile.js';

export async function uploadModelHandler(req, res) {
  if (!req.file) throw new ApiError(400, 'No file received. Send multipart/form-data with field "model".');

  const ext = path.extname(req.file.filename).toLowerCase();
  const valid = await verifyModelFile(req.file.path, ext);
  if (!valid) {
    await fs.unlink(req.file.path).catch(() => {});
    throw new ApiError(422, `File content is not a valid ${ext} model`);
  }

  const base = env.publicBaseUrl || `${req.protocol}://${req.get('host')}`;
  res.status(201).json({
    data: {
      url: `${base}/uploads/${req.file.filename}`,
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
    },
  });
}
