import { z } from 'zod';
import { paginacionSchema } from '../../libs/paginacion.js';

// Campos de una línea: sin saltos de línea (evita inyectar cabeceras en el correo)
const linea = (campo, min, max) =>
    z
        .string({ error: `${campo} es requerido` })
        .trim()
        .min(min, { message: `${campo} debe tener al menos ${min} caracteres` })
        .max(max, { message: `${campo} admite hasta ${max} caracteres` })
        .regex(/^[^\p{Cc}]*$/u, { message: `${campo} contiene caracteres no válidos` });

export const contactoSchema = z.object({
    nombre: linea('El nombre', 2, 100),
    email: z.string().trim().toLowerCase().email({ message: 'Correo electrónico no válido' }).max(254),
    telefono: z.string().trim().regex(/^\+?[\d\s-]{10,20}$/, { message: 'Teléfono no válido' }).optional().or(z.literal('')),
    asunto: linea('El asunto', 3, 120),
    mensaje: z.string({ error: 'El mensaje es requerido' }).trim().min(10, { message: 'El mensaje debe tener al menos 10 caracteres' }).max(3000),
    // Campo trampa: invisible para las personas; los bots lo llenan
    sitio_web: z.string().max(200).optional(),
});

export const listarMensajesSchema = z.object({
    leido: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
    ...paginacionSchema,
});

export const marcarLeidoSchema = z.object({ leido: z.boolean() });
