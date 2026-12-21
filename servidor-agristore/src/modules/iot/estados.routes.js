import { Router } from 'express';
import { 
    saveEstadoDispositivo, 
    getEstadosByMac, 
    getUltimoEstadoByMac,
    getEstadisticasByMac
} from './estados.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireDeviceByMacParam } from './acceso-dispositivo.middleware.js';

const router = Router();

// Ruta para guardar el estado del dispositivo (no requiere autenticación para permitir al ESP32 enviar datos)
router.post('/estado-dispositivo', saveEstadoDispositivo);

// Rutas para consultar estados (requieren autenticación)
router.get('/estado-dispositivo/:macAddress', authRequired, requireDeviceByMacParam, getEstadosByMac);
router.get('/estado-dispositivo/:macAddress/ultimo', authRequired, requireDeviceByMacParam, getUltimoEstadoByMac);
router.get('/estado-dispositivo/:macAddress/estadisticas', authRequired, requireDeviceByMacParam, getEstadisticasByMac);

export default router;

