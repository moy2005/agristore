import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin } from '../../middlewares/role.middleware.js';
import { validateQuery } from '../../middlewares/validate.middleware.js';
import { reporteSchema } from './reportes.schema.js';
import { inicio, reporte } from './reportes.controller.js';

const router = Router();

router.get('/reports/home', authRequired, requireAdmin, inicio);
router.get('/reports/summary', authRequired, requireAdmin, validateQuery(reporteSchema), reporte);

export default router;
