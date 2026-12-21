import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js'; // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';
import {
    getFAQs,          // Controlador para obtener todas las FAQs
    getFAQ,           // Controlador para obtener una FAQ específica
    createFAQ,        // Controlador para crear una nueva FAQ
    updateFAQ,        // Controlador para actualizar una FAQ existente
    deleteFAQ,        // Controlador para eliminar una FAQ
} from './preguntas.controller.js';
import { validateSchema } from '../../middlewares/validate.middleware.js'; // Middleware para validar los datos según un esquema
import { createFAQSchema, updateFAQSchema } from './preguntas.schema.js'; // Esquemas de validación para FAQs

const router = Router();

// Ruta para obtener todas las FAQs (pública)
router.get('/faqs', getFAQs);

// Ruta para obtener una FAQ específica por su ID (pública)
router.get('/faqs/:id', getFAQ);

// Ruta para crear una nueva FAQ (requiere autenticación y validación de esquema)
router.post('/faqs', authRequired, requireAdmin, validateSchema(createFAQSchema), createFAQ);

// Ruta para eliminar una FAQ por su ID (requiere autenticación)
router.delete('/faqs/:id', authRequired, requireAdmin, deleteFAQ);

// Ruta para actualizar una FAQ por su ID (requiere autenticación y validación de esquema)
router.put('/faqs/:id', authRequired, requireAdmin, validateSchema(updateFAQSchema), updateFAQ);

export default router;

