/* Este archivo contiene los controladores relacionados con la autenticación de usuarios en una aplicación basada en Node.js y MongoDB.
Los controladores permiten registrar usuarios, iniciar sesión, cerrar sesión, verificar tokens JWT y obtener información del perfil del usuario autenticado.
Estos controladores interactúan con la base de datos y manejan las cookies para gestionar la autenticación y autorización. */

import crypto from 'node:crypto'
import User from './user.model.js'
import PasswordReset from './password-reset.model.js'
import bcrypt from 'bcryptjs'

const BCRYPT_ROUNDS = 12
const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex')
const normalizeSecret = (value) => String(value).trim().toLowerCase()
import { createAccessToken } from '../../libs/jwt.js'
import { transporter } from '../../libs/mailer.js'
import { CLIENT_URL } from '../../config/env.js'
import { logger } from '../../libs/logger.js';
import { resolverPaginacion, enviarPagina } from '../../libs/paginacion.js'

// Controlador para registrar un nuevo usuario
export const register = async (req, res) => {
    const { email, password, realName, lastName, phoneNumber, secretWord } = req.body;

    try {
        // Validación de campos requeridos
        if (!email || !password || !realName || !lastName || !phoneNumber || !secretWord) {
            return res.status(400).json(["Todos los campos son requeridos"]);
        }

        // Verificar si el usuario ya existe
        const userFound = await User.findOne({ email });
        if (userFound) {
            return res.status(400).json(["El correo ya está en uso"]);
        }

        // Encriptar contraseña
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const secretWordHash = await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS);

        // Crear nuevo usuario con los campos de verificación como null y isVerified en true
        const newUser = new User({
            email,
            password: passwordHash,
            realName,
            lastName,
            phoneNumber,
            secretWord: secretWordHash,
            role: "cliente", // el registro público nunca crea administradores
            verificationCode: null,
            verificationCodeExpires: null,
            isVerified: true
        });

        // Guardar el usuario en la base de datos
        await newUser.save();

        // Responder exitosamente
        return res.status(201).json({
            message: 'Usuario registrado exitosamente',
            success: true
        });

    } catch (error) {
        logger.error({ err: error }, 'Error en registro');
        return res.status(500).json({
            message: "Error al registrar usuario",
            error: error.message
        });
    }
};


// Controlador para iniciar sesión de un usuario
export const login = async (req, res) => {
    const { email, password } = req.body

    try {
        // Buscar al usuario en la base de datos por su email
        const userFound = await User.findOne({ email }).select('+password')





        // Verificar si el usuario no existe
        if (!userFound) return res.status(400).json(["Usuario no encontrado"])

        // Comparar la contraseña proporcionada con la almacenada en la base de datos
        const isMatch = await bcrypt.compare(password, userFound.password)


        // Verificar si las contraseñas no coinciden
        if (!isMatch) return res.status(400).json(["Contraseña incorrecta"])

        // Crear un token JWT para autenticar al usuario
        const token = await createAccessToken({ id: userFound._id, role: userFound.role })

        // Guardar el token en una cookie para mantener la sesión
        res.cookie('token', token)

        // Enviar al cliente los datos del usuario logueado (sin la contraseña)
        res.json({
            id: userFound._id,
            realName: userFound.realName,
            lastName: userFound.lastName,
            email: userFound.email,
            phoneNumber: userFound.phoneNumber,
            role: userFound.role || 'cliente',
            createdAt: userFound.createdAt,
            updatedAt: userFound.updatedAt,
            token
        })
    } catch (error) {
        logger.error({ err: error }, 'Login error');
        // Manejo de errores: devolver un mensaje de error si algo falla
        res.status(500).json({ message: error.message })
    }
}

// Controlador para cerrar sesión de un usuario
export const logout = (req, res) => {
    // Limpiar la cookie que contiene el token
    res.cookie('token', "", {
        expires: new Date(0) // Establecer la cookie con una fecha de expiración pasada
    })
    return res.sendStatus(200) // Responder con un estado exitoso
}

// Controlador para obtener la información del perfil de un usuario
export const profile = async (req, res) => {
    try {
        // Buscar al usuario por su ID obtenido del token
        const userFound = await User.findById(req.user.id)

        // Verificar si el usuario no existe
        if (!userFound) return res.status(400).json(["Usuario no encontrado"])

        // Enviar los datos del usuario al cliente
        return res.json({
            id: userFound._id,
            realName: userFound.realName,
            lastName: userFound.lastName,
            email: userFound.email,
            phoneNumber: userFound.phoneNumber,
            role: userFound.role || 'cliente',
            createdAt: userFound.createdAt,
            updatedAt: userFound.updatedAt,
        })
    } catch (error) {
        // Manejo de errores
        res.status(500).json({ message: error.message })
    }
}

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
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Acción no permitida. Solo para administradores." });
        }

        const { realName, lastName, email, phoneNumber, password, secretWord, role } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ message: "El correo electrónico ya está en uso." });
        }

        const newUser = new User({
            realName,
            lastName,
            email,
            phoneNumber,
            password: await bcrypt.hash(password, BCRYPT_ROUNDS),
            secretWord: await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS),
            role,
        });

        const savedUser = await newUser.save();
        res.status(201).json(savedUser);
    } catch (error) {
        logger.error({ err: error }, "Error al crear usuario");
        return res.status(500).json({ message: "Hubo un fallo al crear el usuario" });
    }
};


export const getUser = async (req, res) => {
    try {

        const user = await User.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        res.json(user);
    } catch (error) {
        return res.status(404).json({ message: "Usuario no encontrado" });
    }
};


export const updateUser = async (req, res) => {
    const isAdmin = req.user.role === 'admin';
    const isSelf = req.user.id === req.params.id;
    const { realName, lastName, email, phoneNumber, secretWord, currentPassword, newPassword, role } = req.body;

    // Solo un administrador puede cambiar roles
    if (role !== undefined && !isAdmin) {
        return res.status(403).json({ message: "No puedes cambiar el rol de un usuario", code: "FORBIDDEN" });
    }

    const user = await User.findById(req.params.id).select('+password');
    if (!user) {
        return res.status(404).json({ message: 'Usuario no encontrado' });
    }

    if (email && email.toLowerCase() !== user.email) {
        const taken = await User.exists({ email: email.toLowerCase(), _id: { $ne: user._id } });
        if (taken) {
            return res.status(400).json({ message: "El correo electrónico ya está en uso." });
        }
        user.email = email;
    }

    if (realName) user.realName = realName;
    if (lastName) user.lastName = lastName;
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (role !== undefined) user.role = role;
    if (secretWord) user.secretWord = await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS);

    if (newPassword) {
        // El propio usuario confirma su contraseña actual; un administrador puede restablecer la de otro
        if (isSelf || !isAdmin) {
            const valid = currentPassword && (await bcrypt.compare(currentPassword, user.password));
            if (!valid) {
                return res.status(400).json({ message: "La contraseña actual no es correcta", code: "INVALID_PASSWORD" });
            }
        }
        user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    }

    await user.save();
    res.json(user);
};


export const deleteUser = async (req, res) => {
    try {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ message: "Acción no permitida. Solo para administradores." });
        }

        if (req.params.id === req.user.id) {
            return res.status(400).json({ message: "No puedes eliminar tu propia cuenta de administrador" });
        }

        const user = await User.findByIdAndDelete(req.params.id);
        if (!user) {
            return res.status(404).json({ message: 'Usuario no encontrado' });
        }
        return res.sendStatus(204);
    } catch (error) {
        return res.status(404).json({ message: "Usuario no encontrado" });
    }
};


// Controlador para verificar la validez del token de sesión
export const verifyToken = async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(401).json({ message: "Usuario no autorizado" });

        return res.json({
            id: user._id,
            realName: user.realName,
            lastName: user.lastName,
            phoneNumber: user.phoneNumber,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt
        });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

//Verfica si el token es valido no regresa ningun dato al fronend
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
            return res.status(500).json({ message: 'No se pudo enviar el correo de recuperación' });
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
        return res.status(401).json({ message: 'Correo o palabra clave incorrectos' });
    }

    const resetUrl = await createResetLink(user._id);
    return res.status(200).json({ message: '¡Excelente!', URL: resetUrl });
};

export const verifyCode = async (req, res) => {
    try {
        const { email, code } = req.body;

        const user = await User.findOne({ email }).select('+verificationCode');

        if (!user) return res.status(404).json({ message: 'Usuario no encontrado.' });
        if (user.isVerified) return res.status(400).json({ message: 'Cuenta ya verificada.' });

        // Validar el código y su expiración
        if (user.verificationCode !== code) return res.status(400).json({ message: 'Código incorrecto.' });
        if (user.verificationCodeExpires < Date.now()) return res.status(400).json({ message: 'Código expirado.' });

        // Marcar como verificado y eliminar el código
        user.isVerified = true;
        user.verificationCode = null;
        user.verificationCodeExpires = null;

        await user.save();

        res.json({ message: 'Cuenta verificada con éxito.' });
    } catch (err) {
        res.status(500).json({ message: 'Error al verificar usuario.', error: err.message });
    }
};


export const sendVerificationCode = async (req, res) => {
    const { email, realName, lastName, phoneNumber, password, secretWord } = req.body;

    try {
        const userFound = await User.findOne({ email });
        if (userFound) return res.status(400).json({ message: "El correo ya está en uso." });

        const verificationCode = crypto.randomBytes(3).toString('hex');
        const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000);

        // Guardar datos en la sesión
        req.session.pendingUser = {
            email,
            realName,
            lastName,
            phoneNumber,
            password: await bcrypt.hash(password, BCRYPT_ROUNDS),
            secretWord: await bcrypt.hash(normalizeSecret(secretWord), BCRYPT_ROUNDS),
            verificationCode: sha256(verificationCode),
            verificationCodeExpires
        };

        // 🔥 Guardar la sesión manualmente
        req.session.save((err) => {
            if (err) {
                logger.error({ err }, "Error guardando sesión");
                return res.status(500).json({ message: "Error al guardar la sesión." });
            }


            // Enviar código por correo
            transporter.sendMail({
                to: email,
                subject: "Código de verificación",
                text: `Tu código de verificación es: ${verificationCode}. Expira en 10 minutos.`,
            });

            return res.status(200).json({ message: "Código de verificación enviado" });
        });

    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};



export const verifyEmailCode = async (req, res) => {
    if (!req.session || !req.session.pendingUser) {
        return res.status(400).json({
            message: "No hay sesión activa o el código expiró.",
            code: "SESSION_EXPIRED"
        });
    }

    const { email, code } = req.body;
    const pendingUser = req.session.pendingUser;

    if (email !== pendingUser.email) {
        return res.status(400).json({ message: "El email no coincide con la sesión actual" });
    }

    if (sha256(code) !== pendingUser.verificationCode) {
        return res.status(400).json({ message: "Código de verificación incorrecto" });
    }

    if (new Date() > new Date(pendingUser.verificationCodeExpires)) {
        return res.status(400).json({ message: "El código ha expirado", code: "CODE_EXPIRED" });
    }

    try {
        const newUser = new User({
            email,
            password: pendingUser.password, // ya viene con hash
            realName: pendingUser.realName,
            lastName: pendingUser.lastName,
            phoneNumber: pendingUser.phoneNumber,
            secretWord: pendingUser.secretWord,
            role: "cliente",
            isVerified: true
        });

        await newUser.save();
        req.session.destroy();

        return res.status(201).json({ success: true, message: "Usuario registrado correctamente" });
    } catch (error) {
        return res.status(500).json({ message: error.message });
    }
};

