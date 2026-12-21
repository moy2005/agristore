import { Router } from 'express';
import { controlActuator } from './actuadores.controller.js';

// Montado en /api/actuadores: POST /api/actuadores/control-actuador
const router = Router();

router.post('/control-actuador', controlActuator);

export default router;
