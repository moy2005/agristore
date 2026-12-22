// Autenticación y cuentas: registro, sesión (cookies httpOnly), perfil, administración de
// usuarios y recuperación de contraseña. Los errores no previstos los atiende el middleware
// de errores (Express 5 reenvía los rechazos de las funciones async).

import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import User from './user.model.js';
import PasswordReset from './password-reset.model.js';
import Sesion from './sesion.model.js';
import { transporter } from '../../libs/mailer.js';
import { CLIENT_URL } from '../../config/env.js';
import { logger } from '../../libs/logger.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js';
import { iniciarSesion, renovarSesion, cerrarSesion, borrarCookies, revocarSesiones } from '../../libs/sesion.js';

const BCRYPT_ROUNDS = 12;
const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const normalizeSecret = (value) => String(value).trim().toLowerCase();

// Hash de una contraseña que no existe: el login tarda lo mismo exista o no la cuenta
const HASH_FALSO = bcrypt.hashSync('contraseña-inexistente', BCRYPT_ROUNDS);

// Datos públicos de la cuenta (nunca contraseñas, palabra secreta ni códigos)
const datosDeUsuario = (user) => ({
    id: user._id,
    realName: user.realName,
    lastName: user.lastName,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role || 'cliente',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
});

const correoEnUso = (res) => res.status(409).json({ message: 'El correo ya está en uso', code: 'EMAIL_IN_USE' });
const noEncontrado = (res) => res.status(404).json({ message: 'Usuario no encontrado', code: 'USER_NOT_FOUND' });

// Registro público: siempre crea clientes
export const register = async (req, res) => {
    const { email, password, realName, lastName, phoneNumber, secretWord } = req.body;
    if (await User.exists({ email })) return correoEnUso(res);

    await User.create({
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        realName,
        lastName,
        phoneNumber,
        secretWord: await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS),
        role: 'cliente',
        isVerified: true,
    });
    res.status(201).json({ message: 'Usuario registrado exitosamente', success: true });
};

// Inicio de sesión: un solo mensaje para correo inexistente o contraseña incorrecta (no revela qué cuentas existen)
export const login = async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    const valida = await bcrypt.compare(password, user?.password || HASH_FALSO);
    if (!user || !valida) {
        return res.status(401).json({ message: 'Correo o contraseña incorrectos', code: 'INVALID_CREDENTIALS' });
    }
    await iniciarSesion(req, res, user);
    res.json(datosDeUsuario(user));
};

// Renueva el acceso con la cookie refresh (rotativa)
export const refresh = async (req, res) => {
    try {
        await renovarSesion(req, res);
    } catch (error) {
        if (error.status !== 401) throw error;
        borrarCookies(res);
        return res.status(401).json({ message: error.message, code: error.code });
    }
    res.sendStatus(204);
};

export const logout = async (req, res) => {
    await cerrarSesion(req);
    borrarCookies(res);
    res.sendStatus(204);
};

export const profile = async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) return noEncontrado(res);
    res.json(datosDeUsuario(user));
};

// Comprueba la sesión al abrir la aplicación
export const verifyToken = async (req, res) => {
    const user = await User.findById(req.user.id);
    if (!user) {
        borrarCookies(res);
        return res.status(401).json({ message: 'Sesión no válida', code: 'INVALID_TOKEN' });
    }
    res.json(datosDeUsuario(user));
};

// Lista de usuarios (solo administradores): ?q= busca por nombre o correo, ?role=, paginación opcional
export const getUsers = async (req, res) => {
    const { q, role, page, limit } = req.validatedQuery;
    const filtro = {};
    if (role) filtro.role = role;
    if (q) {
        const texto = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
        filtro.$or = [{ email: texto }, { realName: texto }, { lastName: texto }];
    }

    const pag = resolverPaginacion({ page, limit });
    const [users, total] = await Promise.all([
        User.find(filtro).sort({ createdAt: -1 }).skip(pag.skip).limit(pag.limit),
        User.countDocuments(filtro),
    ]);
    enviarPagina(res, users, total, pag);
};

export const createUser = async (req, res) => {
    const { realName, lastName, email, phoneNumber, password, secretWord, role } = req.body;
    if (await User.exists({ email })) return correoEnUso(res);

    const user = await User.create({
        realName,
        lastName,
        email,
        phoneNumber,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        secretWord: await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS),
        role,
        isVerified: true,
    });
    res.status(201).json(user);
};

export const getUser = async (req, res) => {
    const user = await User.findById(req.params.id);
    if (!user) return noEncontrado(res);
    res.json(user);
};

export const updateUser = async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const isSelf = req.user.id === req.params.id;
    const { realName, lastName, email, phoneNumber, secretWord, currentPassword, newPassword, role } = req.body;

    // Solo un administrador puede cambiar roles
    if (role !== undefined && !isAdmin) {
        return res.status(403).json({ message: 'No puedes cambiar el rol de un usuario', code: 'FORBIDDEN' });
    }

    const user = await User.findById(req.params.id).select('+password');
    if (!user) return noEncontrado(res);

    if (email && email.toLowerCase() !== user.email) {
        if (await User.exists({ email: email.toLowerCase(), _id: { $ne: user._id } })) return correoEnUso(res);
        user.email = email;
    }

    if (realName) user.realName = realName;
    if (lastName) user.lastName = lastName;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    const cambioDeRol = role !== undefined && role !== user.role;
    if (role !== undefined) user.role = role;
    if (secretWord) user.secretWord = await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS);

    if (newPassword) {
        // El propio usuario confirma su contraseña actual; un administrador puede restablecer la de otro
        if (isSelf || !isAdmin) {
            const valid = currentPassword && (await bcrypt.compare(currentPassword, user.password));
            if (!valid) {
                return res.status(400).json({ message: 'La contraseña actual no es correcta', code: 'INVALID_PASSWORD' });
            }
        }
        user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    }

    await user.save();

    // Contraseña o rol nuevos: se cierran las demás sesiones (la propia sigue abierta)
    if (newPassword || cambioDeRol) {
        await revocarSesiones(user._id, { excepto: isSelf ? req.user.sid : undefined });
    }
    res.json(user);
};

export const deleteUser = async (req, res) => {
    if (req.params.id === req.user.id) {
        return res.status(400).json({ message: 'No puedes eliminar tu propia cuenta de administrador', code: 'SELF_DELETE' });
    }
    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return noEncontrado(res);
    await Sesion.deleteMany({ user: user._id });
    res.sendStatus(204);
};

// --- Recuperación de contraseña -------------------------------------------------------
// El token es aleatorio (no un JWT), de un solo uso, expira en 30 minutos y solo se guarda su hash.

const RESET_TTL_MINUTES = 30;
const GENERIC_FORGOT_MESSAGE = 'Si el correo está registrado, recibirás un enlace para restablecer tu contraseña.';

const createResetLink = async (userId) => {
    const token = crypto.randomBytes(32).toString('base64url');
    // Una sola solicitud activa por usuario
    await PasswordReset.deleteMany({ user: userId, usedAt: null });
    await PasswordReset.create({
        user: userId,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60 * 1000),
    });
    return `${CLIENT_URL}/reset-password/${token}`;
};

const findActiveReset = (token) =>
    PasswordReset.findOne({ tokenHash: sha256(token), usedAt: null, expiresAt: { $gt: new Date() } });

// Verifica si el enlace sigue siendo válido (no devuelve datos del usuario)
export const verifyTokenReset = async (req, res) => {
    const reset = await findActiveReset(String(req.params.token));
    if (!reset) return res.status(400).json({ message: 'El enlace no es válido o ya expiró', code: 'INVALID_RESET_TOKEN' });
    res.status(200).json({ message: 'Token válido' });
};

// Envía el enlace por correo. La respuesta es la misma exista o no la cuenta (evita enumerar usuarios).
export const forgot_password = async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (user) {
        const resetUrl = await createResetLink(user._id);
        try {
            await transporter.sendMail({
                to: user.email,
                subject: 'Recuperación de contraseña',
                html: `<p>Haz clic <a href="${resetUrl}">aquí</a> para restablecer tu contraseña. El enlace es válido durante ${RESET_TTL_MINUTES} minutos y solo puede usarse una vez.</p>
<p>Si no lo solicitaste, ignora este correo.</p>`,
            });
        } catch (error) {
            logger.error({ err: error }, 'Error al enviar el correo de recuperación');
            return res.status(500).json({ message: 'No se pudo enviar el correo de recuperación', code: 'EMAIL_FAILED' });
        }
    }

    res.status(200).json({ message: GENERIC_FORGOT_MESSAGE });
};

export const reset_password = async (req, res) => {
    const { token, newPassword } = req.body;

    // Se marca como usado de forma atómica: dos peticiones simultáneas no pueden usar el mismo token
    const reset = await PasswordReset.findOneAndUpdate(
        { tokenHash: sha256(token), usedAt: null, expiresAt: { $gt: new Date() } },
        { usedAt: new Date() },
    );
    if (!reset) return res.status(400).json({ message: 'El enlace no es válido o ya expiró', code: 'INVALID_RESET_TOKEN' });

    const user = await User.findById(reset.user);
    if (!user) return res.status(400).json({ message: 'El enlace no es válido o ya expiró', code: 'INVALID_RESET_TOKEN' });

    user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    await user.save();
    await PasswordReset.deleteMany({ user: user._id, usedAt: null });
    // Quien tuviera la sesión abierta con la contraseña anterior queda fuera
    await revocarSesiones(user._id);

    try {
        await transporter.sendMail({
            to: user.email,
            subject: 'Contraseña actualizada',
            html: `<p>Tu contraseña se actualizó correctamente. <a href="${CLIENT_URL}/login">Iniciar sesión</a></p>
<p>Si no fuiste tú, restablécela de inmediato y contacta al soporte.</p>`,
        });
    } catch (error) {
        logger.error({ err: error }, 'Error al enviar la confirmación de contraseña');
    }

    res.status(200).json({ message: 'Contraseña actualizada con éxito' });
};

// Recuperación con palabra secreta: si coincide, devuelve el enlace de un solo uso
export const verifyKeyword = async (req, res) => {
    const { email, secretWord } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+secretWord');

    const secretOk = user ? await bcrypt.compare(normalizeSecret(secretWord), user.secretWord) : false;
    if (!secretOk) {
        // Mismo mensaje si no existe la cuenta o si la palabra es incorrecta
        return res.status(401).json({ message: 'Correo o palabra clave incorrectos', code: 'INVALID_CREDENTIALS' });
    }

    const resetUrl = await createResetLink(user._id);
    return res.status(200).json({ message: '¡Excelente!', URL: resetUrl });
};
