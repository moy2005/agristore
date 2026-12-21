import { Router } from 'express';
import { 
    saveAccion, 
    getHistorialByMac, 
    getHistorialByTipo,
    getResumenAcciones,
    getHistorialByMacWithFilter
} from './historial.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireDeviceByMacParam } from './acceso-dispositivo.middleware.js';
import { authenticateDevice } from './autenticar-dispositivo.middleware.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { accionDispositivoSchema } from './iot.schema.js';

const router = Router();

// El ESP32 reporta una acción: se valida y se autentica con X-Device-Key
router.post('/historial-acciones', validateSchema(accionDispositivoSchema), authenticateDevice, saveAccion);

// Rutas para consultar el historial (requieren autenticación)
router.get('/historial-acciones/:macAddress', authRequired, requireDeviceByMacParam, getHistorialByMac);
router.get('/historial-acciones/:macAddress/:accion', authRequired, requireDeviceByMacParam, getHistorialByTipo);
router.get('/historial-acciones/:macAddress/resumen/diario', authRequired, requireDeviceByMacParam, getResumenAcciones);
router.get('/historial/:macAddress', authRequired, requireDeviceByMacParam, getHistorialByMacWithFilter);

export default router;

