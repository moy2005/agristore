import { Router } from 'express';
import { z } from 'zod';
import { eventosLimiter } from '../../middlewares/rate-limit.middleware.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { diaDe } from '../reportes/periodos.js';
import Conteo, { EVENTOS } from './conteo.model.js';

const router = Router();

const eventoSchema = z.object({ evento: z.enum(EVENTOS, { error: 'Evento no válido' }) });

// El navegador solo lo llama si la persona aceptó la medición, y sin cookies: aquí no llega quién es
router.post('/eventos', eventosLimiter, validateSchema(eventoSchema), async (req, res) => {
    await Conteo.updateOne({ dia: diaDe(new Date()), evento: req.body.evento }, { $inc: { veces: 1 } }, { upsert: true });
    res.sendStatus(204);
});

export default router;
