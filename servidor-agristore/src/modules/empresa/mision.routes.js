import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js'; // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';
import {
    getMisiones,       // Controlador para obtener todas las misiones
    getMision,         // Controlador para obtener una misión específica
    createMision,      // Controlador para crear una nueva misión
    updateMision,      // Controlador para actualizar una misión existente
    deleteMision       // Controlador para eliminar una misión
} from './mision.controller.js';
import { validateSchema } from '../../middlewares/validate.middleware.js'; // Middleware para validar los datos según un esquema
import { createMisionSchema } from './mision.schema.js'; // Esquema de validación para la creación de misiones

const router = Router();

// Ruta para obtener todas las misiones (pública)
router.get('/misiones', getMisiones);

// Ruta para obtener una misión específica por su ID (pública)
router.get('/misiones/:id', getMision);

// Ruta para crear una nueva misión (requiere autenticación)
router.post('/misiones', authRequired, requireAdmin, validateSchema(createMisionSchema), createMision);

// Ruta para eliminar una misión por su ID (requiere autenticación)
router.delete('/misiones/:id', authRequired, requireAdmin, deleteMision);

// Ruta para actualizar una misión por su ID (requiere autenticación)
router.put('/misiones/:id', authRequired, requireAdmin, updateMision);

export default router;

