// Controladores y rutas de los contenidos institucionales (misión, visión, políticas,
// preguntas frecuentes, redes sociales y ubicación). Todos siguen el mismo patrón:
// lectura pública, escritura solo para administradores y actualización validada.

import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middlewares/auth.middleware.js';
import { requireAdmin } from '../middlewares/role.middleware.js';
import { validateSchema } from '../middlewares/validate.middleware.js';

export const crearRutasEmpresa = ({ ruta, Modelo, nombre, crearSchema, actualizarSchema, conAutor = true }) => {
    const noEncontrado = (res) => res.status(404).json({ message: `${nombre} no encontrada`, code: 'NOT_FOUND' });
    // Los documentos públicos no exponen quién los creó
    const publico = (consulta) => consulta.select('-user');

    const router = Router();
    const admin = [authRequired, requireAdmin];

    router.get(ruta, async (req, res) => {
        res.json(await publico(Modelo.find().sort({ createdAt: 1 })));
    });

    router.get(`${ruta}/:id`, async (req, res) => {
        const doc = await publico(Modelo.findById(req.params.id));
        if (!doc) return noEncontrado(res);
        res.json(doc);
    });

    router.post(ruta, ...admin, validateSchema(crearSchema), async (req, res) => {
        const doc = await Modelo.create({ ...req.body, ...(conAutor && { user: req.user.id }) });
        res.status(201).json(doc);
    });

    // Todos estos contenidos pueden activarse o desactivarse con { estado }
    const schemaActualizar = (actualizarSchema ?? crearSchema.partial()).extend({ estado: z.boolean().optional() });

    router.put(`${ruta}/:id`, ...admin, validateSchema(schemaActualizar), async (req, res) => {
        const doc = await Modelo.findByIdAndUpdate(req.params.id, req.body, { returnDocument: 'after', runValidators: true });
        if (!doc) return noEncontrado(res);
        res.json(doc);
    });

    router.delete(`${ruta}/:id`, ...admin, async (req, res) => {
        const doc = await Modelo.findByIdAndDelete(req.params.id);
        if (!doc) return noEncontrado(res);
        res.sendStatus(204);
    });

    return router;
};
