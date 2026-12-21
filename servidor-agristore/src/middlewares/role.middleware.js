// Autorización por rol. Se usa después de authRequired.
export const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({
            message: 'No tienes permiso para realizar esta acción',
            code: 'FORBIDDEN',
        });
    }
    next();
};

export const requireAdmin = requireRole('admin');

// Permite al propio usuario (según un parámetro de la ruta) o a un administrador
export const requireSelfOrAdmin = (param = 'id') => (req, res, next) => {
    if (req.user?.role === 'admin' || req.user?.id === req.params[param]) return next();
    return res.status(403).json({
        message: 'No tienes permiso para acceder a este recurso',
        code: 'FORBIDDEN',
    });
};
