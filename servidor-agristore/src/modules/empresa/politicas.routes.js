import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js'; // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';
import {
    getPoliticas,       // Controlador para obtener todas las políticas
    getPolitica,         // Controlador para obtener una política específica
    createPolitica,      // Controlador para crear una nueva política
    updatePolitica,      // Controlador para actualizar una política existente
    deletePolitica       // Controlador para eliminar una política
} from './politicas.controller.js';
import { validateSchema } from '../../middlewares/validate.middleware.js'; // Middleware para validar los datos según un esquema
import { createPoliticaSchema } from './politicas.schema.js'; // Esquema de validación para la creación de políticas

const router = Router();

// Ruta para obtener todas las políticas (pública)
router.get('/politicas', getPoliticas);

// Ruta para obtener una política específica por su ID (pública)
router.get('/politicas/:id', getPolitica);

// Ruta para crear una nueva política (requiere autenticación)
router.post('/politicas', authRequired, requireAdmin, validateSchema(createPoliticaSchema), createPolitica);

// Ruta para eliminar una política por su ID (requiere autenticación)
router.delete('/politicas/:id', authRequired, requireAdmin, deletePolitica);

// Ruta para actualizar una política por su ID (requiere autenticación)
router.put('/politicas/:id', authRequired, requireAdmin, updatePolitica);

export default router;

