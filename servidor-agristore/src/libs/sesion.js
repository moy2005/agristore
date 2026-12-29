// Sesión con dos cookies httpOnly:
// - access: JWT de 15 minutos que lee authRequired.
// - refresh: valor aleatorio de 7 días (en la base solo su hash), solo se envía a /api/session.
// El navegador nunca puede leer ninguna de las dos desde JavaScript.
//
// Una tercera, `sesion=1`, sí se puede leer y no da acceso a nada: le dice a la tienda que vale la pena
// preguntar quién es. Sin ella, quien solo mira no hace dos peticiones que siempre responden 401.

import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import Sesion from '../modules/auth/sesion.model.js';
import User from '../modules/auth/user.model.js';
import { TOKEN_SECRET, NODE_ENV } from '../config/env.js';
import { logger } from './logger.js';

export const ACCESS_MINUTOS = 15;
export const REFRESH_DIAS = 7;
// Dos pestañas pueden renovar a la vez con el mismo token: dentro de esta ventana no se trata como robo
const GRACIA_MS = 30 * 1000;

const sha256 = (valor) => crypto.createHash('sha256').update(String(valor)).digest('hex');

const opciones = (path, maxAge) => ({
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: 'lax',
    path,
    maxAge,
});
const ACCESS_COOKIE = ['access', '/api'];
const REFRESH_COOKIE = ['refresh', '/api/session'];
const AVISO_COOKIE = ['sesion', '/'];
const REFRESH_MS = REFRESH_DIAS * 24 * 60 * 60 * 1000;

// sid (la familia) identifica la sesión: la cookie refresh no llega a las demás rutas del API
export const firmarAcceso = (user, sid) =>
    jwt.sign({ id: String(user._id), role: user.role, sid }, TOKEN_SECRET, { expiresIn: `${ACCESS_MINUTOS}m` });

const ponerAcceso = (res, user, sid) =>
    res.cookie(ACCESS_COOKIE[0], firmarAcceso(user, sid), opciones(ACCESS_COOKIE[1], ACCESS_MINUTOS * 60 * 1000));

// Crea una sesión nueva (o continúa una familia al renovar) y pone las dos cookies
export const iniciarSesion = async (req, res, user, familia = crypto.randomUUID()) => {
    const token = crypto.randomBytes(32).toString('base64url');
    await Sesion.create({
        user: user._id,
        tokenHash: sha256(token),
        familia,
        expiresAt: new Date(Date.now() + REFRESH_MS),
        userAgent: req.get('user-agent')?.slice(0, 200),
        ip: req.ip,
    });
    ponerAcceso(res, user, familia);
    res.cookie(REFRESH_COOKIE[0], token, opciones(REFRESH_COOKIE[1], REFRESH_MS));
    res.cookie(AVISO_COOKIE[0], '1', { ...opciones(AVISO_COOKIE[1], REFRESH_MS), httpOnly: false });
};

export const borrarCookies = (res) => {
    for (const [nombre, path] of [ACCESS_COOKIE, REFRESH_COOKIE]) {
        res.clearCookie(nombre, { httpOnly: true, secure: NODE_ENV === 'production', sameSite: 'lax', path });
    }
    res.clearCookie(AVISO_COOKIE[0], { secure: NODE_ENV === 'production', sameSite: 'lax', path: AVISO_COOKIE[1] });
};

class SesionError extends Error {
    constructor(code, message) {
        super(message);
        this.status = 401;
        this.code = code;
    }
}

// Renueva la sesión: el refresh token se usa una sola vez. Devuelve el usuario.
export const renovarSesion = async (req, res) => {
    const token = req.cookies?.refresh;
    if (!token) throw new SesionError('NO_SESSION', 'No hay una sesión activa');
    const tokenHash = sha256(token);
    const ahora = new Date();

    const sesion = await Sesion.findOneAndUpdate(
        { tokenHash, usadoAt: null, revocadaAt: null, expiresAt: { $gt: ahora } },
        { $set: { usadoAt: ahora } },
        { returnDocument: 'after' },
    );

    if (!sesion) {
        const previa = await Sesion.findOne({ tokenHash }).lean();
        // Renovación simultánea desde otra pestaña: solo se renueva el acceso
        if (previa && !previa.revocadaAt && previa.usadoAt && ahora - previa.usadoAt < GRACIA_MS && previa.expiresAt > ahora) {
            const user = await User.findById(previa.user).select('role');
            if (user) {
                ponerAcceso(res, user, previa.familia);
                return user;
            }
        }
        // Un token ya usado que vuelve a llegar: alguien más pudo copiarlo
        if (previa?.usadoAt && !previa.revocadaAt) {
            await Sesion.updateMany({ familia: previa.familia, revocadaAt: null }, { $set: { revocadaAt: ahora } });
            logger.warn({ user: String(previa.user) }, 'Refresh token reutilizado: se revocó la sesión');
        }
        throw new SesionError('SESSION_EXPIRED', 'Tu sesión expiró. Inicia sesión de nuevo');
    }

    const user = await User.findById(sesion.user).select('role');
    if (!user) throw new SesionError('SESSION_EXPIRED', 'Tu sesión expiró. Inicia sesión de nuevo');
    await iniciarSesion(req, res, user, sesion.familia);
    return user;
};

// Cierra la sesión de este navegador (toda su familia de tokens)
export const cerrarSesion = async (req) => {
    const token = req.cookies?.refresh;
    if (!token) return;
    const sesion = await Sesion.findOne({ tokenHash: sha256(token) }).select('familia').lean();
    if (sesion) await Sesion.updateMany({ familia: sesion.familia, revocadaAt: null }, { $set: { revocadaAt: new Date() } });
};

// Cierra todas las sesiones de un usuario, salvo opcionalmente la que tiene el id `excepto`
export const revocarSesiones = async (userId, { excepto } = {}) => {
    await Sesion.updateMany(
        { user: userId, revocadaAt: null, ...(excepto && { familia: { $ne: excepto } }) },
        { $set: { revocadaAt: new Date() } },
    );
};
