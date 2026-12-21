// Bloquea la inyección de operadores de MongoDB ({"email": {"$ne": null}}, "a.b", etc.)
// en el cuerpo, la query y los parámetros, antes de que lleguen a una consulta.

const isDangerousKey = (key) => key.startsWith('$') || key.includes('.');

const hasDangerousKeys = (value, depth = 0) => {
    if (depth > 10) return true; // estructuras anormalmente profundas
    if (Array.isArray(value)) return value.some((item) => hasDangerousKeys(item, depth + 1));
    if (value && typeof value === 'object') {
        return Object.entries(value).some(
            ([key, inner]) => isDangerousKey(key) || hasDangerousKeys(inner, depth + 1),
        );
    }
    return false;
};

export const blockMongoOperators = (req, res, next) => {
    if (hasDangerousKeys(req.body) || hasDangerousKeys(req.query) || hasDangerousKeys(req.params)) {
        return res.status(400).json({
            message: 'La petición contiene caracteres no permitidos',
            code: 'INVALID_INPUT',
        });
    }
    next();
};
