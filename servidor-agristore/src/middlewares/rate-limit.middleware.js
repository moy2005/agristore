// Límites de intentos por IP. Frenan fuerza bruta, enumeración y abuso del envío de correos.
// Nota: en serverless el contador vive en la memoria de cada instancia; es una primera barrera.

import { rateLimit } from 'express-rate-limit';

const handler = (message) => (req, res, next, options) => {
    res.status(options.statusCode).json({ message, code: 'RATE_LIMITED' });
};

const limiter = (windowMinutes, limit, message, extra = {}) =>
    rateLimit({
        windowMs: windowMinutes * 60 * 1000,
        limit,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        handler: handler(message),
        ...extra,
    });

// Todo el API: tope amplio contra abuso general
export const apiLimiter = limiter(1, 300, 'Demasiadas peticiones. Intenta de nuevo en un minuto.');

// Inicio de sesión: solo cuentan los intentos fallidos
export const loginLimiter = limiter(15, 10, 'Demasiados intentos de inicio de sesión. Espera 15 minutos.', {
    skipSuccessfulRequests: true,
});

// Renovación de la sesión (una cada 15 minutos por pestaña en uso normal)
export const sessionLimiter = limiter(15, 60, 'Demasiadas renovaciones de sesión. Espera unos minutos.');

// Registro y contraseña nueva
export const authLimiter = limiter(15, 20, 'Demasiados intentos. Espera 15 minutos.');

// Cambios en la cuenta: solo cuentan los fallidos (adivinar la contraseña actual con una sesión ajena)
export const accountLimiter = limiter(15, 20, 'Demasiados intentos. Espera 15 minutos.', { skipSuccessfulRequests: true });

// Envío de correos (recuperación y verificación)
export const emailLimiter = limiter(60, 5, 'Se alcanzó el límite de correos. Intenta de nuevo en una hora.');

// Comandos a actuadores IoT
export const iotCommandLimiter = limiter(1, 30, 'Demasiados comandos seguidos. Espera un momento.');

// Conteo de visitas a productos, carrito y pedidos
export const eventosLimiter = limiter(1, 60, 'Demasiadas peticiones. Intenta de nuevo en un minuto.');

// Creación de pedidos
export const orderLimiter = limiter(15, 20, 'Demasiados pedidos seguidos. Espera unos minutos.');

// Formulario de contacto
export const contactLimiter = limiter(60, 5, 'Ya enviaste varios mensajes. Intenta de nuevo en una hora.');
