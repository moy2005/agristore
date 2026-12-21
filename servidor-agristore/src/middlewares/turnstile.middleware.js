// Verificación anti-bots con Cloudflare Turnstile.
// El cliente envía el token del widget en la cabecera `cf-turnstile-response`; aquí se valida
// contra Cloudflare antes de tocar la base de datos o enviar correos. Cada token sirve una vez.

import { TURNSTILE_SECRET_KEY, NODE_ENV } from '../config/env.js';
import { logger } from '../libs/logger.js';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_TOKEN_LENGTH = 2048;

const fail = (res, status, code, message) => res.status(status).json({ message, code });

const siteverify = async ({ secret, token, ip }) => {
    const response = await fetch(VERIFY_URL, {
        method: 'POST',
        body: new URLSearchParams({ secret, response: token, ...(ip && { remoteip: ip }) }),
        signal: AbortSignal.timeout(5000),
    });
    return response.json();
};

/**
 * Crea el verificador. `action` debe coincidir con la que el widget declara en esa página,
 * así un token obtenido en el login no sirve para registrarse.
 * Sin clave secreta solo se omite fuera de producción (desarrollo y pruebas).
 */
export const createTurnstile = ({ secret = TURNSTILE_SECRET_KEY, env = NODE_ENV, verify = siteverify } = {}) => {
    if (!secret && env === 'production') {
        logger.error('Falta TURNSTILE_SECRET_KEY: los formularios protegidos responderán 503');
    }

    return (action) => async (req, res, next) => {
        if (!secret) {
            if (env !== 'production') return next();
            return fail(res, 503, 'CAPTCHA_UNAVAILABLE', 'La verificación de seguridad no está disponible');
        }

        const token = req.get('cf-turnstile-response');
        if (!token || token.length > MAX_TOKEN_LENGTH) {
            return fail(res, 400, 'CAPTCHA_REQUIRED', 'Completa la verificación de seguridad');
        }

        let result;
        try {
            result = await verify({ secret, token, ip: req.ip });
        } catch (err) {
            logger.error({ err }, 'No se pudo contactar a Cloudflare Turnstile');
            return fail(res, 503, 'CAPTCHA_UNAVAILABLE', 'La verificación de seguridad no está disponible, inténtalo de nuevo');
        }

        // Las claves de prueba de Cloudflare no devuelven action; se aceptan solo fuera de producción
        const testingKey = result?.metadata?.result_with_testing_key === true;
        const actionOk = testingKey ? env !== 'production' : result?.action === action;

        if (!result?.success || !actionOk) {
            logger.warn({ action, errors: result?.['error-codes'] }, 'Turnstile rechazado');
            return fail(res, 403, 'CAPTCHA_FAILED', 'No se pudo verificar que eres una persona. Inténtalo de nuevo');
        }

        next();
    };
};

export const verifyTurnstile = createTurnstile();
