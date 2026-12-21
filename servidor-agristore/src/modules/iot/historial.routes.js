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

const router = Router();

// Ruta para guardar una acción en el historial
router.post('/historial-acciones', saveAccion);

// Rutas para consultar el historial (requieren autenticación)
router.get('/historial-acciones/:macAddress', authRequired, requireDeviceByMacParam, getHistorialByMac);
router.get('/historial-acciones/:macAddress/:accion', authRequired, requireDeviceByMacParam, getHistorialByTipo);
router.get('/historial-acciones/:macAddress/resumen/diario', authRequired, requireDeviceByMacParam, getResumenAcciones);
router.get('/historial/:macAddress', authRequired, requireDeviceByMacParam, getHistorialByMacWithFilter);

export default router;

