import { Router } from 'express';
import { getServiceStatus } from '../controllers/servicesController.js';
const router = Router();
router.get('/status', getServiceStatus);
export default router;
