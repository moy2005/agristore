import { Router } from 'express';
import { createCategory, getCategories, getCategoryById, updateCategory, orderCategories, deleteCategory } from './categorias.controller.js';
import { createCategorySchema, updateCategorySchema, orderCategoriesSchema, deleteCategoryQuerySchema } from './categorias.schema.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin } from '../../middlewares/role.middleware.js';
import { validateSchema, validateQuery } from '../../middlewares/validate.middleware.js';

const router = Router();
const admin = [authRequired, requireAdmin];

router.get('/categories', getCategories);
router.get('/categories/:id', getCategoryById);

router.post('/categories', ...admin, validateSchema(createCategorySchema), createCategory);
router.patch('/categories/order', ...admin, validateSchema(orderCategoriesSchema), orderCategories);
router.put('/categories/:id', ...admin, validateSchema(updateCategorySchema), updateCategory);
router.delete('/categories/:id', ...admin, validateQuery(deleteCategoryQuerySchema), deleteCategory);

export default router;
