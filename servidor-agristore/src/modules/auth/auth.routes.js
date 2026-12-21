import { Router } from 'express';
import { 
    login, 
    register, 
    logout, 
    profile, 
    verifyToken,
    verifyTokenReset, 
    forgot_password, 
    reset_password, 
    verifyKeyword, 
    verifyCode, 
    sendVerificationCode,   
    verifyEmailCode,getUsers,getUser,deleteUser,createUser,updateUser         
} from './auth.controller.js';
import { loginLimiter, authLimiter, emailLimiter } from '../../middlewares/rate-limit.middleware.js';
import { authRequired } from '../../middlewares/auth.middleware.js';
import { validateSchema, validateQuery } from '../../middlewares/validate.middleware.js';
import { requireAdmin, requireSelfOrAdmin } from '../../middlewares/role.middleware.js';
import { adminCreateUserSchema, updateUserSchema, listUsersQuerySchema, registerSchema, loginSchema, emailSchema, verifyKeywordSchema, resetPasswordSchema, verifyCodeSchema } from './auth.schema.js';
import { verifyTurnstile } from '../../middlewares/turnstile.middleware.js';

const router = Router();

// Rutas de registro y verificación
router.post('/register', authLimiter, verifyTurnstile('register'), validateSchema(registerSchema), register);


router.post('/verify-email/:token', verifyToken);
router.post('/verifyCode', authLimiter, validateSchema(verifyCodeSchema), verifyCode);

// Nuevas rutas para el sistema de verificación por código
router.post('/send-verification-code', emailLimiter, verifyTurnstile('register'), validateSchema(registerSchema), sendVerificationCode);  // Envía el código de verificación
router.post('/verify-email-code', authLimiter, validateSchema(verifyCodeSchema), verifyEmailCode);           // Verifica el código enviado

// Rutas de autenticación
router.post('/login', loginLimiter, verifyTurnstile('login'), validateSchema(loginSchema), login);
router.post('/logout', logout);
router.get('/verify', authRequired, verifyToken);

// Rutas de recuperación de contraseña
router.get('/verifyToken/:token', verifyTokenReset);


router.post('/forgot-password', emailLimiter, verifyTurnstile('recover'), validateSchema(emailSchema), forgot_password);
router.post('/verify-keyword', authLimiter, verifyTurnstile('recover'), validateSchema(verifyKeywordSchema), verifyKeyword);
router.post('/reset-password', authLimiter, validateSchema(resetPasswordSchema), reset_password);
router.post('/send-email', emailLimiter, verifyTurnstile('recover'), validateSchema(emailSchema), forgot_password); // alias histórico de /forgot-password

// Ruta de perfil
router.get('/profile', authRequired, profile);

// Rutas para usuarios
router.get("/users", authRequired, requireAdmin, validateQuery(listUsersQuerySchema), getUsers); // Obtener todos los usuarios
router.get("/users/:id", authRequired, requireSelfOrAdmin(), getUser); // Obtener un usuario por ID
router.post("/users", authRequired, requireAdmin, validateSchema(adminCreateUserSchema), createUser); // Crear un nuevo usuario
router.put("/users/:id", authRequired, requireSelfOrAdmin(), validateSchema(updateUserSchema), updateUser); // Actualizar un usuario
router.delete("/users/:id", authRequired, requireAdmin, deleteUser); // Eliminar un usuario


export default router;

