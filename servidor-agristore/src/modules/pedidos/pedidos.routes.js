import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin, requireRole } from '../../middlewares/role.middleware.js';
import { validateSchema, validateQuery } from '../../middlewares/validate.middleware.js';
import { orderLimiter } from '../../middlewares/rate-limit.middleware.js';
import { crearPedidoSchema, cambiarEstadoSchema, listarPedidosSchema, misPedidosSchema } from './pedidos.schema.js';
import { crearPedido, misPedidos, obtenerPedido, cancelarPedido, listarPedidos, cambiarEstado } from './pedidos.controller.js';

const router = Router();

// Cliente
router.post('/orders', authRequired, requireRole('cliente'), orderLimiter, validateSchema(crearPedidoSchema), crearPedido);
router.get('/orders/mine', authRequired, validateQuery(misPedidosSchema), misPedidos);

// Administración
router.get('/orders', authRequired, requireAdmin, validateQuery(listarPedidosSchema), listarPedidos);
router.patch('/orders/:id/status', authRequired, requireAdmin, validateSchema(cambiarEstadoSchema), cambiarEstado);

// Cliente (el suyo) o administrador
router.get('/orders/:id', authRequired, obtenerPedido);
router.post('/orders/:id/cancel', authRequired, cancelarPedido);

export default router;
