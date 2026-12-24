import { Router } from 'express';
import { getHistorial, saveAccion } from './historial.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireDeviceByMacParam } from './acceso-dispositivo.middleware.js';
import { authenticateDevice } from './autenticar-dispositivo.middleware.js';
import { validateQuery, validateSchema } from '../../middlewares/validate.middleware.js';
import { accionDispositivoSchema, historialQuerySchema } from './iot.schema.js';

const router = Router();

// El ESP32 reporta una acción: se valida y se autentica con X-Device-Key
router.post('/historial-acciones', validateSchema(accionDispositivoSchema), authenticateDevice, saveAccion);

// Lo consulta el panel (dueño o administrador)
router.get('/historial/:macAddress', authRequired, requireDeviceByMacParam, validateQuery(historialQuerySchema), getHistorial);

export default router;
