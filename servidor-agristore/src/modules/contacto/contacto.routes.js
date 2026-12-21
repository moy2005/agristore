import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin } from '../../middlewares/role.middleware.js';
import { validateSchema, validateQuery } from '../../middlewares/validate.middleware.js';
import { contactLimiter } from '../../middlewares/rate-limit.middleware.js';
import { verifyTurnstile } from '../../middlewares/turnstile.middleware.js';
import { contactoSchema, listarMensajesSchema, marcarLeidoSchema } from './contacto.schema.js';
import { enviarMensaje, listarMensajes, marcarLeido, borrarMensaje } from './contacto.controller.js';

const router = Router();

router.post('/contact', contactLimiter, verifyTurnstile('contact'), validateSchema(contactoSchema), enviarMensaje);
router.get('/contact', authRequired, requireAdmin, validateQuery(listarMensajesSchema), listarMensajes);
router.patch('/contact/:id', authRequired, requireAdmin, validateSchema(marcarLeidoSchema), marcarLeido);
router.delete('/contact/:id', authRequired, requireAdmin, borrarMensaje);

export default router;
