import jwt from 'jsonwebtoken';
import { TOKEN_SECRET } from '../config/env.js';

// Lee el JWT de acceso de la cookie httpOnly "access". Si expiró, el cliente llama a
// POST /api/session/refresh y repite la petición.
export const authRequired = (req, res, next) => {
    const token = req.cookies?.access;
    if (!token) {
        return res.status(401).json({ message: 'Inicia sesión para continuar', code: 'NO_TOKEN' });
    }
    try {
        const { id, role, sid } = jwt.verify(token, TOKEN_SECRET);
        req.user = { id, role, sid };
        next();
    } catch (err) {
        const expirado = err.name === 'TokenExpiredError';
        return res.status(401).json({
            message: expirado ? 'La sesión expiró' : 'Sesión no válida',
            code: expirado ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN',
        });
    }
};
