import { Router } from 'express';
import { controlActuator } from './actuadores.controller.js';
import { iotCommandLimiter } from '../../middlewares/rate-limit.middleware.js';

// Montado en /api/actuadores: POST /api/actuadores/control-actuador
const router = Router();

router.post('/control-actuador', iotCommandLimiter, controlActuator);

export default router;
