// Este archivo define los esquemas de validación para las rutas de registro e inicio de sesión de usuarios, utilizando la biblioteca Zod. 
// Los esquemas aseguran que los datos enviados por el cliente cumplan con los requisitos necesarios, 
// como el formato del correo y la longitud mínima de la contraseña.
import { z } from 'zod'; // Importar Zod para definir y validar esquemas de datos

// Regla de contraseña compartida por registro y restablecimiento
export const passwordRule = z.string({ error: 'La contraseña es requerida' })
    .min(8, {
        message: 'La contraseña debe tener al menos 8 caracteres',
    })
    .max(100, {
        message: 'La contraseña no debe superar los 100 caracteres',
    })
    .regex(/[A-Z]/, {
        message: 'La contraseña debe contener al menos una letra mayúscula',
    })
    .regex(/[a-z]/, {
        message: 'La contraseña debe contener al menos una letra minúscula',
    })
    .regex(/[0-9]/, {
        message: 'La contraseña debe contener al menos un número',
    })
    .regex(/[@$!%*?&]/, {
        message: 'La contraseña debe contener al menos un carácter especial (@$!%*?&)',
    });

// Esquema de validación para el registro de un usuario
export const registerSchema = z.object({

    realName: z.string({ error: 'El nombre real es requerido' }).min(2, {
        message: 'El nombre real debe tener al menos 2 caracteres',
    }).max(50, {
        message: 'El nombre real no debe superar los 50 caracteres',
    }).regex(/^[a-zA-Z\s]+$/, {
        message: 'El nombre real solo puede contener letras y espacios',
    }),

    lastName: z.string({ error: 'El apellido es requerido' }).min(2, {
        message: 'El apellido debe tener al menos 2 caracteres',
    }).max(50, {
        message: 'El apellido no debe superar los 50 caracteres',
    }).regex(/^[a-zA-Z\s]+$/, {
        message: 'El apellido solo puede contener letras y espacios',
    }),

    phoneNumber: z.string({ error: 'El número de teléfono es requerido' })
    .regex(/^\d{10}$/, {
        message: 'El número de teléfono debe contener exactamente 10 dígitos',
    }),

    email: z.string({ error: 'El correo es requerido' }).email({
        message: 'Correo inválido',
    }),

    password: passwordRule,

    secretWord: z.string({ error: 'La palabra secreta es requerida' })
    .min(4, {
        message: 'La palabra secreta debe tener al menos 4 caracteres',
    })
    .max(50, {
        message: 'La palabra secreta no debe superar los 50 caracteres',
    })
    .regex(/^[a-zA-Z0-9\s]+$/, {
        message: 'La palabra secreta solo puede contener letras, números y espacios',
    })
});

// Alta de usuarios desde el panel de administración: permite elegir el rol
export const adminCreateUserSchema = registerSchema.extend({
    role: z.enum(["admin", "cliente"]).default("cliente"),
});

// Esquema de validación para el inicio de sesión de un usuario
export const loginSchema = z.object({
    email: z.string({ error: 'El correo es requerido' }).email({
        message: 'Correo inválido',
    }),

    password: z.string({ error: 'La contraseña es requerida' })
});
// Correo para recuperación de contraseña
export const emailSchema = z.object({
    email: z.string({ error: 'El correo es requerido' }).email({ message: 'Correo inválido' }),
});

// Recuperación con palabra secreta
export const verifyKeywordSchema = z.object({
    email: z.string({ error: 'El correo es requerido' }).email({ message: 'Correo inválido' }),
    secretWord: z.string({ error: 'La palabra clave es requerida' }).min(1).max(50),
});

// Restablecimiento de contraseña
export const resetPasswordSchema = z.object({
    token: z.string({ error: 'El enlace no es válido' }).min(10).max(2000),
    newPassword: passwordRule,
});

// Código de verificación enviado por correo
export const verifyCodeSchema = z.object({
    email: z.string({ error: 'El correo es requerido' }).email({ message: 'Correo inválido' }),
    code: z.string({ error: 'El código es requerido' }).min(4).max(12),
});

// Actualización de perfil o de usuario. Todos los campos son opcionales;
// los textos vacíos se tratan como "sin cambios" (así los envía el formulario de perfil).
const optionalText = (schema) =>
    z.preprocess((value) => (value === '' || value === null ? undefined : value), schema.optional());

export const updateUserSchema = z.object({
    realName: optionalText(z.string().trim().min(2).max(50)),
    lastName: optionalText(z.string().trim().min(2).max(50)),
    email: optionalText(z.string().trim().email({ message: 'Correo inválido' })),
    phoneNumber: optionalText(z.string().regex(/^\d{10}$/, { message: 'El número de teléfono debe contener exactamente 10 dígitos' })),
    secretWord: optionalText(z.string().trim().min(4).max(50)),
    currentPassword: optionalText(z.string().max(100)),
    newPassword: optionalText(passwordRule),
    role: z.enum(['admin', 'cliente']).optional(),
});

// GET /users (administradores)
export const listUsersQuerySchema = z.object({
    q: z.string().trim().max(100).optional(),
    role: z.enum(['admin', 'cliente']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
});
