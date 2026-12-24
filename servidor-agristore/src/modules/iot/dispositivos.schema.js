import { z } from 'zod';
import { macRule } from './iot.schema.js';

// Esquema de validación para la creación de dispositivos
export const createDispositivoSchema = z.object({
    macAddress: macRule,
    name: z
        .string({ error: 'El nombre es requerido' })
        .trim()
        .min(3, "El nombre debe tener al menos 3 caracteres")
        .max(50, "El nombre no puede tener más de 50 caracteres"),
});

// Esquema de validación para la actualización de dispositivos (solo estos campos se pueden cambiar)
export const updateDispositivoSchema = z.object({
    macAddress: macRule.optional(),
    name: z
        .string()
        .trim()
        .min(3, "El nombre debe tener al menos 3 caracteres")
        .max(50, "El nombre no puede tener más de 50 caracteres")
        .optional(),
    user: z.string().regex(/^[a-f\d]{24}$/i, { message: 'Usuario no válido' }).optional(), // solo administradores
});
