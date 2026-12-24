// Garantiza que toda respuesta de error (status >= 400) tenga la forma { message, code }.
// Los controladores pueden responder { message } o una lista de mensajes; aquí se completa
// el código según el status y se quitan detalles internos de los errores 5xx en producción.

import { NODE_ENV } from '../config/env.js';

const CODIGOS = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    413: 'PAYLOAD_TOO_LARGE',
    429: 'RATE_LIMITED',
    503: 'SERVICE_UNAVAILABLE',
};

export const normalizarErrores = (req, res, next) => {
    const json = res.json.bind(res);
    res.json = (body) => {
        if (res.statusCode < 400) return json(body);

        let message;
        let code;
        let errors;
        if (Array.isArray(body)) {
            errors = body.map(String);
            message = errors.join('. ');
        } else if (body && typeof body === 'object') {
            ({ message, code, errors } = body);
        } else if (typeof body === 'string') {
            message = body;
        }

        code = typeof code === 'string' ? code : CODIGOS[res.statusCode] || 'SERVER_ERROR';
        if (!message) message = res.statusCode >= 500 ? 'Error interno del servidor' : 'La petición no es válida';
        if (res.statusCode >= 500 && NODE_ENV === 'production' && code === 'SERVER_ERROR') {
            message = 'Error interno del servidor';
        }

        // Se conservan solo los campos documentados (sin stack, error ni otros detalles)
        const extra = Array.isArray(errors) ? { errors } : {};
        const permitido = body && typeof body === 'object' && !Array.isArray(body) ? body : {};
        for (const campo of ['product', 'disponible', 'productos']) {
            if (campo in permitido) extra[campo] = permitido[campo];
        }
        return json({ message, code, ...extra });
    };
    next();
};
