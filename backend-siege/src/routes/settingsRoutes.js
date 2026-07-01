import { Router } from 'express';
import { getEmailConfig, getThresholds } from '../controllers/settingsController.js';
const router = Router();
router.get('/thresholds', getThresholds);
router.get('/email', getEmailConfig);
export default router;
