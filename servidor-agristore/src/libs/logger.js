// Registro estructurado con pino. Los campos sensibles se reemplazan por [REDACTED]
// antes de escribir cualquier línea (cabeceras de autenticación, contraseñas, tokens…).

import pino from 'pino';
import { NODE_ENV } from '../config/env.js';

const level = process.env.LOG_LEVEL || (NODE_ENV === 'test' ? 'silent' : 'info');

export const logger = pino({
    level,
    redact: {
        paths: [
            'req.headers.authorization',
            'req.headers.cookie',
            'res.headers["set-cookie"]',
            '*.password',
            '*.newPassword',
            '*.currentPassword',
            '*.secretWord',
            '*.token',
            '*.code',
        ],
        censor: '[REDACTED]',
    },
    // En desarrollo, salida legible; en producción (Vercel), JSON de una línea
    ...(NODE_ENV === 'development' && {
        transport: { target: 'pino-pretty', options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } },
    }),
});
