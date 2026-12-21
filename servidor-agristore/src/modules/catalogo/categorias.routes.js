import { Router } from 'express';
import { createCategory, getCategories, getCategoryById, updateCategory, deleteCategory } from './categorias.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';  // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';

const router = Router();

// Crear categoría
router.post('/categories',authRequired, requireAdmin, createCategory);

// Obtener todas las categorías
router.get('/categories', getCategories);

// Obtener categoría por ID
router.get('/categories/:id', getCategoryById);

// Actualizar categoría por ID
router.put('/categories/:id',authRequired, requireAdmin, updateCategory);

// Eliminar categoría por ID
router.delete('/categories/:id',authRequired, requireAdmin, deleteCategory);

export default router;
