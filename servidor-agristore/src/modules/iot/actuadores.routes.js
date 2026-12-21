import { Router } from 'express';
import { controlActuator } from './actuadores.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireDeviceByMacBody } from './acceso-dispositivo.middleware.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { controlActuadorSchema } from './actuadores.schema.js';
import { iotCommandLimiter } from '../../middlewares/rate-limit.middleware.js';

// Montado en /api/actuadores: POST /api/actuadores/control-actuador
const router = Router();

router.post(
    '/control-actuador',
    authRequired,
    iotCommandLimiter,
    validateSchema(controlActuadorSchema),
    requireDeviceByMacBody,
    controlActuator,
);

export default router;
