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
import { validateSchema } from '../../middlewares/validate.middleware.js';
import { registerSchema, loginSchema } from './auth.schema.js';

const router = Router();

// Rutas de registro y verificación
router.post('/register', authLimiter, validateSchema(registerSchema), register);


router.post('/verify-email/:token', verifyToken);
router.post('/verifyCode', authLimiter, verifyCode);

// Nuevas rutas para el sistema de verificación por código
router.post('/send-verification-code', emailLimiter, sendVerificationCode);  // Envía el código de verificación
router.post('/verify-email-code', authLimiter, verifyEmailCode);           // Verifica el código enviado

// Rutas de autenticación
router.post('/login', loginLimiter, validateSchema(loginSchema), login);
router.post('/logout', logout);
router.get('/verify', authRequired, verifyToken);

// Rutas de recuperación de contraseña
router.get('/verifyToken/:token', verifyTokenReset);


router.post('/forgot-password', emailLimiter, forgot_password);
router.post('/verify-keyword', authLimiter, verifyKeyword);
router.post('/reset-password', authLimiter, reset_password);
router.post('/send-email', emailLimiter, forgot_password); // alias histórico de /forgot-password

// Ruta de perfil
router.get('/profile', authRequired, profile);

// Rutas para usuarios
router.get("/users",authRequired, getUsers); // Obtener todos los usuarios
router.get("/users/:id", getUser); // Obtener un usuario por ID
router.post("/users",authRequired, createUser); // Crear un nuevo usuario
router.put("/users/:id", authRequired, updateUser); // Actualizar un usuario
router.delete("/users/:id", authRequired, deleteUser); // Eliminar un usuario


export default router;

