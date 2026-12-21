import { Router } from 'express';  // Importar Router de Express para definir rutas
import { authRequired } from '../../middlewares/auth.middleware.js';  // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';
import {
    getProducts,       // Controlador para obtener todos los productos del usuario
    getProduct,        // Controlador para obtener un producto específico
    createProduct,     // Controlador para crear un nuevo producto
    updateProduct,     // Controlador para actualizar un producto existente
    deleteProduct,
    addReview      // Controlador para eliminar un producto
} from './productos.controller.js';
import { validateSchema, validateQuery } from '../../middlewares/validate.middleware.js';
import { createProductSchema, updateProductSchema, reviewSchema, listProductsQuerySchema } from './productos.schema.js';

const router = Router();  // Crea una nueva instancia de Router

// Ruta para obtener todos los productos del usuario
// Ahora esta ruta es pública, por lo que no lleva 'authRequired'
router.get('/products', validateQuery(listProductsQuerySchema), getProducts);

// Ruta para obtener un producto específico por su ID
// Ahora esta ruta es pública, por lo que no lleva 'authRequired'
router.get('/products/:id', getProduct);

// Ruta para crear un nuevo producto
// Requiere autenticación para crear productos
router.post('/products', authRequired, requireAdmin, validateSchema(createProductSchema), createProduct);

// Ruta para eliminar un producto por su ID
// Requiere autenticación para eliminar productos
router.delete('/products/:id', authRequired, requireAdmin, deleteProduct);

// Ruta para actualizar un producto por su ID
// Requiere autenticación para actualizar productos
router.put('/products/:id', authRequired, requireAdmin, validateSchema(updateProductSchema), updateProduct);

router.post('/products/:id/reviews', authRequired, validateSchema(reviewSchema), addReview);

// Exporta el router para que pueda ser utilizado en otras partes de la aplicación
export default router;
