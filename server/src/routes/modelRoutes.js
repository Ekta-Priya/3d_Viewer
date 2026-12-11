import { Router } from 'express';
import { uploadModel } from '../middleware/upload.js';
import { uploadModelHandler } from '../controllers/modelController.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.post('/upload', uploadModel, asyncHandler(uploadModelHandler));
export default router;
