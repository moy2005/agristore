import { Router } from 'express';  // Importar Router de Express
import { authRequired } from '../../middlewares/auth.middleware.js';  // Middleware para verificar autenticación
import { purchaseProduct } from './ventas.controller.js';
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { purchaseSchema } from './ventas.schema.js';

const router = Router();  // Crear una nueva instancia de Router

// Ruta para registrar una compra
// - Método: POST
// - Middleware: 'authRequired' asegura que el usuario esté autenticado
// - Controlador: 'purchaseProduct' maneja la lógica para registrar la venta
router.post('/products/:id/purchase', authRequired, validateSchema(purchaseSchema), purchaseProduct);

export default router;

