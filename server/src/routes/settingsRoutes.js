import { Router } from 'express';
import { asyncHandler as h } from '../utils/asyncHandler.js';
import {
  createSetting,
  deleteSetting,
  getLatestSetting,
  getSetting,
  listSettings,
} from '../controllers/settingsController.js';

const router = Router();
router.route('/').post(h(createSetting)).get(h(listSettings));
router.get('/latest', h(getLatestSetting)); // must stay above /:id
router.route('/:id').get(h(getSetting)).delete(h(deleteSetting));
export default router;
