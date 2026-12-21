// Manejo centralizado de errores. Todas las respuestas de error tienen la forma
// { message, code } para que el cliente pueda mostrarlas de forma uniforme.

import { NODE_ENV } from '../config/env.js';
import { logger } from '../libs/logger.js';

// Ruta no encontrada
export const notFound = (req, res) => {
    res.status(404).json({
        message: `No existe la ruta ${req.method} ${req.originalUrl}`,
        code: 'NOT_FOUND',
    });
};

// Errores no controlados en rutas y middlewares
// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
    let status = err.status || err.statusCode || 500;
    let code = err.code && typeof err.code === 'string' ? err.code : 'SERVER_ERROR';
    let message = err.message || 'Error interno del servidor';

    if (err.type === 'entity.parse.failed') {
        status = 400; code = 'INVALID_JSON'; message = 'El cuerpo de la petición no es JSON válido';
    } else if (err.type === 'entity.too.large') {
        status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'El cuerpo de la petición es demasiado grande';
    } else if (err.name === 'CastError') {
        status = 400; code = 'INVALID_ID'; message = 'Identificador no válido';
    } else if (err.name === 'ValidationError') {
        status = 400; code = 'VALIDATION_ERROR';
    } else if (err.code === 11000) {
        // Índice único: el valor ya existe (correo, MAC, nombre de categoría…)
        status = 409; code = 'DUPLICATE';
        message = `Ya existe un registro con ese valor${err.keyValue ? ` (${Object.keys(err.keyValue).join(', ')})` : ''}`;
    } else if (err.name === 'CorsError') {
        status = 403; code = 'CORS_NOT_ALLOWED';
    } else if (err.name === 'MongooseServerSelectionError' || err.name === 'MongoServerSelectionError') {
        status = 503; code = 'DB_UNAVAILABLE'; message = 'Base de datos no disponible';
    }

    if (status >= 500) {
        logger.error({ err }, `[${req.method} ${req.originalUrl}]`);
        // En producción no se exponen detalles internos
        if (NODE_ENV === 'production' && code === 'SERVER_ERROR') message = 'Error interno del servidor';
    }

    res.status(status).json({ message, code });
};
