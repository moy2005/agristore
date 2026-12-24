import { Router } from 'express';
import { 
    saveEstadoDispositivo, 
    getEstadosByMac, 
    getUltimoEstadoByMac,
    getGraficaByMac,
    getEstadisticasByMac
} from './estados.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireDeviceByMacParam } from './acceso-dispositivo.middleware.js';
import { authenticateDevice } from './autenticar-dispositivo.middleware.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { telemetriaSchema } from './iot.schema.js';

const router = Router();

// El ESP32 envía su telemetría: se valida y se autentica con X-Device-Key (ver autenticar-dispositivo)
router.post('/estado-dispositivo', validateSchema(telemetriaSchema), authenticateDevice, saveEstadoDispositivo);

// Rutas para consultar estados (requieren autenticación)
router.get('/estado-dispositivo/:macAddress', authRequired, requireDeviceByMacParam, getEstadosByMac);
router.get('/estado-dispositivo/:macAddress/ultimo', authRequired, requireDeviceByMacParam, getUltimoEstadoByMac);
router.get('/estado-dispositivo/:macAddress/grafica', authRequired, requireDeviceByMacParam, getGraficaByMac);
router.get('/estado-dispositivo/:macAddress/estadisticas', authRequired, requireDeviceByMacParam, getEstadisticasByMac);

export default router;

