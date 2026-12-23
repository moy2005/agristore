// Controladores y rutas de los contenidos institucionales (misión, visión, políticas,
// preguntas frecuentes, redes sociales y ubicación). Todos siguen el mismo patrón:
// lectura pública de lo activo, escritura solo para administradores y actualización validada.

import { Router } from 'express';
import { z } from 'zod';
import { authRequired } from '../middlewares/auth.middleware.js';
import { requireAdmin } from '../middlewares/role.middleware.js';
import { validateSchema } from '../middlewares/validate.middleware.js';

export const crearRutasEmpresa = ({ ruta, Modelo, nombre, crearSchema, conAutor = true }) => {
    const noEncontrado = (res) => res.status(404).json({ message: `${nombre} no encontrada`, code: 'NOT_FOUND' });
    // Al público solo le llega lo activo, y sin quién lo creó
    const ACTIVO = { estado: { $ne: false } };
    const EN_ORDEN = { orden: 1, createdAt: 1 };
    // Todos estos contenidos pueden activarse o desactivarse con { estado }
    const conEstado = (schema) => schema.extend({ estado: z.boolean({ error: 'El estado debe ser verdadero o falso' }).optional() });

    const router = Router();
    const admin = [authRequired, requireAdmin];

    router.get(ruta, async (req, res) => {
        res.json(await Modelo.find(ACTIVO).select('-user').sort(EN_ORDEN));
    });

    // Para el panel: también lo inactivo
    router.get(`${ruta}/todos`, ...admin, async (req, res) => {
        res.json(await Modelo.find().select('-user').sort(EN_ORDEN));
    });

    router.get(`${ruta}/:id`, async (req, res) => {
        const doc = await Modelo.findOne({ _id: req.params.id, ...ACTIVO }).select('-user');
        if (!doc) return noEncontrado(res);
        res.json(doc);
    });

    router.post(ruta, ...admin, validateSchema(conEstado(crearSchema)), async (req, res) => {
        const doc = await Modelo.create({ ...req.body, ...(conAutor && { user: req.user.id }) });
        res.status(201).json(doc);
    });

    router.put(`${ruta}/:id`, ...admin, validateSchema(conEstado(crearSchema.partial())), async (req, res) => {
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
