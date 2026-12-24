import { Router } from 'express';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { requireAdmin } from '../../middlewares/role.middleware.js';
import Mensaje from '../contacto/mensaje.model.js';
import Pedido from '../pedidos/pedido.model.js';
import Product, { POCAS_EXISTENCIAS } from '../catalogo/producto.model.js';

const router = Router();

// Lo que espera a alguien: los números del menú de administración
router.get('/admin/pending', authRequired, requireAdmin, async (req, res) => {
    const [pedidos, mensajes, porAgotarse] = await Promise.all([
        Pedido.countDocuments({ estado: 'pagado' }),
        Mensaje.countDocuments({ leido: false }),
        Product.countDocuments({ stock: { $lte: POCAS_EXISTENCIAS } }),
    ]);
    res.json({ pedidos, mensajes, porAgotarse });
});

export default router;
