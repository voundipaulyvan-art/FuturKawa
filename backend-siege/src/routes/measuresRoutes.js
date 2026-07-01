import { Router } from 'express';
import { createSensorMeasures, getSensorMeasures } from '../controllers/measuresController.js';
const router = Router();
router.get('/sensors', getSensorMeasures);
router.post('/sensors', createSensorMeasures);
export default router;
