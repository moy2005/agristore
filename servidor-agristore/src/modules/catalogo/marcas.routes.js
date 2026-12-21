import { Router } from 'express';
import { 
    createMarca, 
    getMarcas, 
    getMarcaById, 
    updateMarca, 
    deleteMarca 
} from './marcas.controller.js';
import { authRequired } from '../../middlewares/auth.middleware.js';  // Middleware para verificar autenticación
import { requireAdmin } from '../../middlewares/role.middleware.js';


const router = Router();

router.post('/marcas', authRequired, requireAdmin,createMarca); 
router.get('/marcas', getMarcas); 
router.get('/marcas/:id', getMarcaById); 
router.put('/marcas/:id',authRequired, requireAdmin, updateMarca); 
router.delete('/marcas/:id',authRequired, requireAdmin, deleteMarca); 

export default router;
