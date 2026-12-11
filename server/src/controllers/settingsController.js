import mongoose from 'mongoose';
import { z } from 'zod';
import { ViewerSetting } from '../models/ViewerSetting.js';
import { ApiError } from '../utils/ApiError.js';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'must be a #RRGGBB colour');

const createSchema = z.object({
  backgroundColor: hex,
  wireframe: z.boolean(),
  environment: z.boolean().optional(),
  tintColor: hex.nullable().optional(),
  modelUrl: z.string().url().max(500).nullable().optional(),
  modelName: z.string().max(200).nullable().optional(),
  annotations: z
    .array(z.object({ label: z.string().trim().min(1).max(80), position: z.tuple([z.number(), z.number(), z.number()]) }))
    .max(50)
    .optional(),
});

export async function createSetting(req, res) {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) throw new ApiError(400, 'Validation failed', parsed.error.flatten().fieldErrors);
  // timestamp is always assigned by the server, never trusted from the client
  const doc = await ViewerSetting.create({ ...parsed.data, timestamp: new Date() });
  res.status(201).json({ data: doc });
}

export async function listSettings(req, res) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 20, 1), 100);
  const page = Math.max(Number.parseInt(req.query.page, 10) || 1, 1);
  const [data, total] = await Promise.all([
    ViewerSetting.find().sort({ timestamp: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    ViewerSetting.countDocuments(),
  ]);
  res.json({ data, meta: { total, page, limit } });
}

export async function getLatestSetting(_req, res) {
  const doc = await ViewerSetting.findOne().sort({ timestamp: -1 }).lean();
  if (!doc) throw new ApiError(404, 'No saved settings yet');
  res.json({ data: doc });
}

export async function getSetting(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  const doc = await ViewerSetting.findById(req.params.id).lean();
  if (!doc) throw new ApiError(404, 'Setting not found');
  res.json({ data: doc });
}

export async function deleteSetting(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(400, 'Invalid id');
  const doc = await ViewerSetting.findByIdAndDelete(req.params.id);
  if (!doc) throw new ApiError(404, 'Setting not found');
  res.status(204).end();
}
