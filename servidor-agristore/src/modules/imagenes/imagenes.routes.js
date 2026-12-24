import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin } from '../../middlewares/role.middleware.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { permisoDeSubida } from './imagenes.controller.js';

const router = Router();

const permisoSchema = z.object({ carpeta: z.enum(['productos', 'categorias'], { error: 'Indica si la foto es de un producto o de una categoría' }) });

router.post('/images/permission', authRequired, requireAdmin, validateSchema(permisoSchema), permisoDeSubida);

export default router;
